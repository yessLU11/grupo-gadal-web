// Constantes y ayudas del panel de cotizaciones
import { z } from "zod";
import type { EstadoCotizacion } from "@/types";

export const ESTADOS_COTIZACION: Record<EstadoCotizacion, string> = {
  pendiente: "Pendiente",
  en_revision: "En revisión",
  contactado: "Contactado",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};

export const POR_PAGINA = 20;

export function esEstado(valor: string): valor is EstadoCotizacion {
  return Object.hasOwn(ESTADOS_COTIZACION, valor);
}

// Perú no tiene horario de verano: siempre UTC-5
const formatoFecha = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  dateStyle: "medium",
  timeStyle: "short",
});
export const formatearFecha = (iso: string) => formatoFecha.format(new Date(iso));

// Instante en que empieza en Lima el día "AAAA-MM-DD" (+dias); null si no es fecha
export function inicioDelDia(fecha: string, dias = 0) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const instante = new Date(`${fecha}T00:00:00-05:00`);
  if (Number.isNaN(instante.getTime()) || !instante.toISOString().startsWith(fecha)) return null;
  instante.setUTCDate(instante.getUTCDate() + dias);
  return instante.toISOString();
}

const COLUMNAS_BUSQUEDA = [
  "codigo_cotizacion",
  "empresa_nombre",
  "cliente_nombre",
  "cliente_email",
  "cliente_telefono",
];

// Filtro para .or() que busca el texto tal cual. Se usa imatch (expresión
// regular) porque en ilike PostgREST convierte "*" en comodín y no se puede
// escapar. Primero se escapa la expresión y luego la cadena entre comillas,
// para que comas, paréntesis o comillas no cambien la consulta.
export function filtroBusqueda(texto: string) {
  const regex = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const valor = `"${regex.replace(/["\\]/g, "\\$&")}"`;
  return COLUMNAS_BUSQUEDA.map((columna) => `${columna}.imatch.${valor}`).join(",");
}

// items_json puede venir de cualquiera: solo se muestra lo que tiene esta forma
const item = z.object({
  id: z.string().uuid().optional().catch(undefined),
  codigo: z.string().nullable().catch(null),
  nombre: z.string(),
  modelo: z.string().catch(""),
  cantidad: z.number().int().positive(),
});

export function leerItems(valor: unknown) {
  const filas = Array.isArray(valor) ? valor : [];
  return filas.flatMap((fila) => {
    const valido = item.safeParse(fila);
    return valido.success ? [valido.data] : [];
  });
}
