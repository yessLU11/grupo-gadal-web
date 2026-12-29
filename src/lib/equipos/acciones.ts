"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { createClient } from "@/lib/supabase/server";
import { aFila } from "./conversion";
import { esquemaEquipo } from "./esquema";
import { BUCKET, MAXIMO_FOTOS, rutaEnStorage } from "./rutas-fotos";

export type Resultado = { ok: true; aviso?: string } | { ok: false; mensaje: string };

const SIN_CAMBIOS =
  "No se guardó ningún cambio: el equipo ya no existe o no tienes permiso para editarlo.";

const esquemaId = z.string().uuid();

// Catálogo, inicio y fichas leen de la misma tabla
function revalidarSitio() {
  revalidatePath("/", "layout");
}

// No se exporta: quien la usa ya pasó por exigirRol()
async function actualizar(id: unknown, cambios: Record<string, unknown>): Promise<Resultado> {
  const valido = esquemaId.safeParse(id);
  if (!valido.success) return { ok: false, mensaje: SIN_CAMBIOS };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("maquinarias")
    .update(cambios)
    .eq("id", valido.data)
    .select("id");

  if (error) {
    console.error("No se pudo actualizar el equipo:", error.message);
    return { ok: false, mensaje: "No se pudo guardar. Inténtalo de nuevo." };
  }
  if (data.length === 0) return { ok: false, mensaje: SIN_CAMBIOS };

  revalidarSitio();
  return { ok: true };
}

export async function cambiarEstado(id: unknown, estado: unknown): Promise<Resultado> {
  await exigirRol(["admin"]);
  const valido = esquemaEquipo.shape.estado.safeParse(estado);
  if (!valido.success) return { ok: false, mensaje: "Estado no válido." };
  return actualizar(id, { estado: valido.data });
}

export async function cambiarDestacado(id: unknown, destacado: unknown): Promise<Resultado> {
  await exigirRol(["admin"]);
  if (typeof destacado !== "boolean") return { ok: false, mensaje: "Dato no válido." };
  return actualizar(id, { destacado });
}

export async function cambiarVisibilidad(id: unknown, activo: unknown): Promise<Resultado> {
  await exigirRol(["admin"]);
  if (typeof activo !== "boolean") return { ok: false, mensaje: "Dato no válido." };
  return actualizar(id, { activo });
}

type ResultadoGuardar =
  | { ok: true; id: string }
  | { ok: false; mensaje: string; campo?: "slug" | "codigo" };

// id null = equipo nuevo
export async function guardarEquipo(id: unknown, datos: unknown): Promise<ResultadoGuardar> {
  await exigirRol(["admin"]);

  const validos = esquemaEquipo.safeParse(datos);
  if (!validos.success) return { ok: false, mensaje: "Revisa los datos del formulario." };

  const existente = id === null ? null : esquemaId.safeParse(id);
  if (existente && !existente.success) return { ok: false, mensaje: SIN_CAMBIOS };

  const fila = aFila(validos.data);
  const supabase = await createClient();
  const tabla = supabase.from("maquinarias");
  const { data, error } = existente
    ? await tabla.update(fila).eq("id", existente.data).select("id")
    : // Los equipos nuevos nacen ocultos
      await tabla.insert({ ...fila, activo: false }).select("id");

  if (error) {
    if (error.code === "23505") {
      const campo = error.message.includes("codigo") ? "codigo" : "slug";
      return { ok: false, campo, mensaje: `Ya hay otro equipo con ese ${campo === "codigo" ? "código" : "slug"}.` };
    }
    console.error("No se pudo guardar el equipo:", error.message);
    return { ok: false, mensaje: "No se pudo guardar. Inténtalo de nuevo." };
  }
  if (data.length === 0) return { ok: false, mensaje: SIN_CAMBIOS };

  revalidarSitio();
  return { ok: true, id: data[0].id };
}

const esquemaFotos = z.object({
  galeria: z.array(z.string().min(1).max(500)).max(MAXIMO_FOTOS),
  principal: z.string().nullable(),
});

// Las fotos ya están subidas: aquí se guarda el orden y se borran las retiradas
export async function guardarFotos(id: unknown, fotos: unknown): Promise<Resultado> {
  await exigirRol(["admin"]);

  const equipo = esquemaId.safeParse(id);
  const validas = esquemaFotos.safeParse(fotos);
  if (!equipo.success || !validas.success) {
    return { ok: false, mensaje: `No se pudieron guardar las fotos (máximo ${MAXIMO_FOTOS}).` };
  }
  const { galeria, principal } = validas.data;

  const supabase = await createClient();
  const { data: actual, error } = await supabase
    .from("maquinarias")
    .select("galeria, imagen_url")
    .eq("id", equipo.data)
    .maybeSingle();

  if (error) {
    console.error("No se pudieron leer las fotos:", error.message);
    return { ok: false, mensaje: "No se pudo guardar. Inténtalo de nuevo." };
  }
  if (!actual) return { ok: false, mensaje: SIN_CAMBIOS };

  const anteriores = new Set<string>(
    [...(actual.galeria as string[]), actual.imagen_url as string | null].filter(
      (url): url is string => !!url
    )
  );
  const admitidas = galeria.every((url) => anteriores.has(url) || rutaEnStorage(url, equipo.data));
  if (!admitidas || (galeria.length > 0 && !galeria.includes(principal ?? ""))) {
    return { ok: false, mensaje: "Las fotos enviadas no son válidas." };
  }

  const resultado = await actualizar(equipo.data, {
    galeria,
    imagen_url: galeria.length > 0 ? principal : null,
  });
  if (!resultado.ok) return resultado;

  const sobrantes = [...anteriores]
    .filter((url) => !galeria.includes(url))
    .map((url) => rutaEnStorage(url, equipo.data))
    .filter((ruta): ruta is string => ruta !== null);
  if (sobrantes.length === 0) return resultado;

  const borrado = await supabase.storage.from(BUCKET).remove(sobrantes);
  if (borrado.error || borrado.data.length < sobrantes.length) {
    return {
      ok: true,
      aviso: `La foto se quitó del equipo, pero no se pudo borrar el archivo: ${sobrantes.join(", ")}`,
    };
  }
  return resultado;
}

// Borra la fila y después todo lo que haya en su carpeta, incluidos huérfanos
export async function eliminarEquipo(id: unknown): Promise<Resultado> {
  await exigirRol(["admin"]);

  const equipo = esquemaId.safeParse(id);
  if (!equipo.success) return { ok: false, mensaje: SIN_CAMBIOS };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("maquinarias")
    .delete()
    .eq("id", equipo.data)
    .select("id");

  if (error) {
    console.error("No se pudo eliminar el equipo:", error.message);
    return { ok: false, mensaje: "No se pudo eliminar. Inténtalo de nuevo." };
  }
  if (data.length === 0) {
    return { ok: false, mensaje: "No se eliminó: el equipo ya no existe o no tienes permiso." };
  }

  const archivos = supabase.storage.from(BUCKET);
  const lista = await archivos.list(equipo.data, { limit: 1000 });
  let limpio = !lista.error;
  if (lista.data?.length) {
    const rutas = lista.data.map((archivo) => `${equipo.data}/${archivo.name}`);
    const borrado = await archivos.remove(rutas);
    limpio = !borrado.error && borrado.data.length === rutas.length;
  }

  revalidarSitio();
  // Se redirige desde aquí porque la página del equipo ya no existe
  redirect(`/admin/equipos?eliminado=${limpio ? "ok" : equipo.data}`);
}
