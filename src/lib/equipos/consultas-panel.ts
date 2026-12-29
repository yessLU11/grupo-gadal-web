import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { FilaEquipo, ResumenEquipo } from "./tipos";

// Lecturas con la sesión del usuario: RLS permite al personal ver también los ocultos.
// Quien las llame debe haber ejecutado antes exigirRol().

const RESUMEN =
  "id, codigo, slug, nombre, categoria, sector, estado, destacado, activo, imagen_url";

const DETALLE = `${RESUMEN}, marca, modelo, anio, capacidad, potencia_hp, peso_operativo_kg, descripcion_corta, descripcion, orden, especificaciones_json, aplicaciones, galeria`;

export async function listarEquiposPanel(): Promise<ResumenEquipo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("maquinarias")
    .select(RESUMEN)
    .order("orden")
    .order("nombre");

  if (error) throw new Error(`No se pudieron leer los equipos: ${error.message}`);
  return data as ResumenEquipo[];
}

export async function obtenerEquipoPanel(id: string): Promise<FilaEquipo | null> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("maquinarias")
    .select(DETALLE)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<FilaEquipo, { merge: false }>();

  if (error) throw new Error(`No se pudo leer el equipo: ${error.message}`);
  return data;
}

// Valores ya usados, para sugerirlos en el formulario
export async function listarSugerencias() {
  const equipos = await listarEquiposPanel();
  const unicos = (valores: string[]) =>
    [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));

  return {
    tipos: unicos(equipos.map((e) => e.categoria)),
    sectores: unicos(equipos.map((e) => e.sector)),
  };
}
