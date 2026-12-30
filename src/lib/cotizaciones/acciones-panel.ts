"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { createClient } from "@/lib/supabase/server";
import { ESTADOS_COTIZACION } from "./panel";

export type ResultadoPanel = { ok: true } | { ok: false; mensaje: string };

const esquema = z.object({
  id: z.string().uuid(),
  estado: z.enum(Object.keys(ESTADOS_COTIZACION) as [string, ...string[]]),
  // Vacío = sin total todavía
  total: z
    .string()
    .trim()
    .regex(/^(\d{1,8}([.,]\d{1,2})?)?$/)
    .transform((v) => (v === "" ? null : Number(v.replace(",", ".")))),
});

export async function actualizarCotizacion(entrada: unknown): Promise<ResultadoPanel> {
  await exigirRol(["admin", "comercial"]);

  const valida = esquema.safeParse(entrada);
  if (!valida.success) {
    return { ok: false, mensaje: "Revisa el total: un monto en soles con hasta 2 decimales." };
  }
  const { id, estado, total } = valida.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cotizaciones")
    .update({ estado, total_estimado: total })
    .eq("id", id)
    .select("id");

  if (error) {
    console.error("No se pudo actualizar la cotización:", error.code);
    return { ok: false, mensaje: "No se pudo guardar. Inténtalo de nuevo." };
  }
  if (data.length === 0) {
    return {
      ok: false,
      mensaje: "No se guardó: la cotización no existe o no tienes permiso para editarla.",
    };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
