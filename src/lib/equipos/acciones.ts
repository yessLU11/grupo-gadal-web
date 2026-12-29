"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { createClient } from "@/lib/supabase/server";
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
