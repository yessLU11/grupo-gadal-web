"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { createClient } from "@/lib/supabase/server";
import { aFila } from "./conversion";
import { esquemaEquipo } from "./esquema";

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
