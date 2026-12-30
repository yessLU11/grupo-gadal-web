"use server";

import { createHash } from "node:crypto";
import { crearClientePublico } from "@/lib/supabase/publico";
import {
  MAXIMO_CANTIDAD,
  VERSION_PRIVACIDAD,
  esquemaSolicitud,
} from "@/lib/validaciones/cotizacion";

export type ResultadoEnvio =
  // yaRegistrada: se guardó en un intento anterior; lo escrito después no se guardó
  | { ok: true; codigo: string; yaRegistrada?: true }
  | { ok: false; motivo: "no-publicados"; ids: string[] }
  | { ok: false; motivo: "error"; mensaje: string };

const FALLO: ResultadoEnvio = {
  ok: false,
  motivo: "error",
  mensaje: "No pudimos registrar su solicitud. Inténtelo de nuevo en unos minutos.",
};

// 32 símbolos sin los que se confunden al dictar (0/O, 1/I)
const ALFABETO = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const INTENTOS = 5;

// Sale del id de la solicitud; "intento" da otro código si el anterior ya existe
function generarCodigo(id: string, intento: number) {
  const anio = new Intl.DateTimeFormat("en", { timeZone: "America/Lima", year: "numeric" })
    .format(new Date());
  const bytes = createHash("sha256").update(`${id}:${intento}`).digest();
  const sufijo = Array.from(bytes.subarray(0, 6), (b) => ALFABETO[b % ALFABETO.length]).join("");
  return `COT-${anio}-${sufijo}`;
}

// En los logs solo va el código del error: los detalles incluyen datos del cliente
function registrarFallo(paso: string, codigo?: string) {
  console.error(`Cotización: falló ${paso}`, codigo ?? "");
}

// Acción pública: cualquiera puede llamarla, así que todo se valida aquí
export async function crearCotizacion(entrada: unknown): Promise<ResultadoEnvio> {
  const valida = esquemaSolicitud.safeParse(entrada);
  if (!valida.success) {
    return { ok: false, motivo: "error", mensaje: "Revise los datos del formulario." };
  }
  const { origen, datos, trampa } = valida.data;
  const id = valida.data.id.toLowerCase();
  // Error y no un éxito falso: si fuera una persona, no perdería su solicitud
  if (trampa !== "") return FALLO;

  try {
    const supabase = crearClientePublico();

    const buscarGuardada = async () => {
      const { data, error } = await supabase.rpc("codigo_de_cotizacion", { p_id: id });
      if (error) registrarFallo("la búsqueda del envío", error.code);
      return typeof data === "string" ? data : null;
    };

    // Reintento de algo ya guardado: mismo código, aunque el catálogo haya cambiado
    const guardada = await buscarGuardada();
    if (guardada) return { ok: true, codigo: guardada, yaRegistrada: true };

    // Un equipo repetido en el carrito cuenta una sola vez
    const cantidades = new Map<string, number>();
    if (origen === "carrito") {
      for (const equipo of valida.data.equipos) {
        const clave = equipo.id.toLowerCase();
        cantidades.set(
          clave,
          Math.min(MAXIMO_CANTIDAD, (cantidades.get(clave) ?? 0) + equipo.cantidad)
        );
      }
      if (cantidades.size === 0) {
        return { ok: false, motivo: "error", mensaje: "Su lista de cotización está vacía." };
      }
    }

    let items: object[] = [];
    if (cantidades.size > 0) {
      const { data, error } = await supabase
        .from("maquinarias")
        .select("id, codigo, nombre, modelo")
        .in("id", [...cantidades.keys()])
        .eq("activo", true);

      if (error) {
        registrarFallo("la lectura de equipos", error.code);
        return FALLO;
      }
      const publicados = new Map(data.map((fila) => [fila.id as string, fila]));
      const ids = [...cantidades.keys()].filter((clave) => !publicados.has(clave));
      if (ids.length > 0) return { ok: false, motivo: "no-publicados", ids };

      items = [...cantidades].map(([clave, cantidad]) => ({
        ...publicados.get(clave),
        cantidad,
        tipoOperacion: datos.tipoOperacion,
      }));
    }

    const fila = {
      id,
      origen,
      cliente_nombre: datos.nombresApellidos,
      cliente_email: datos.correo,
      cliente_telefono: datos.celular,
      codigo_pais: datos.codigoPais,
      tipo_documento: datos.tipoDocumento,
      numero_documento: datos.numeroDocumento,
      empresa_nombre: datos.tipoDocumento === "RUC" ? datos.razonSocial || null : null,
      pais: datos.pais,
      departamento: datos.departamento,
      tipo_maquinaria: origen === "contacto" ? datos.tipoMaquinaria || null : null,
      equipo_adicional: origen === "carrito" ? datos.equipoAdicional || null : null,
      mensaje: datos.mensaje || null,
      items_json: items,
      acepta_privacidad: datos.aceptaPrivacidad,
      version_privacidad: VERSION_PRIVACIDAD,
    };

    for (let intento = 0; intento < INTENTOS; intento++) {
      const codigo = generarCodigo(id, intento);
      // Sin .select(): el público no puede leer cotizaciones
      const { error } = await supabase
        .from("cotizaciones")
        .insert({ ...fila, codigo_cotizacion: codigo });

      if (!error) return { ok: true, codigo };
      if (error.code !== "23505") {
        registrarFallo("el guardado", error.code);
        return FALLO;
      }
      // Choque: o ya se guardó esta solicitud (dos envíos a la vez)
      // o el código es de otra y se prueba el siguiente
      const previa = await buscarGuardada();
      if (previa) return { ok: true, codigo: previa, yaRegistrada: true };
    }
    registrarFallo("el guardado: códigos repetidos");
    return FALLO;
  } catch (error) {
    registrarFallo("el envío", error instanceof Error ? error.name : undefined);
    return FALLO;
  }
}
