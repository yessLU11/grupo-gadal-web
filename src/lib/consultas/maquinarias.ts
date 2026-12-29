import { cache } from "react";
import { crearClientePublico } from "@/lib/supabase/publico";
import type { EspecificacionTecnica, EstadoEquipo, Maquinaria } from "@/types";

const IMAGEN_SIN_FOTO = "/images/maquinaria/sin-foto.svg";

interface FilaMaquinaria {
  id: string;
  codigo: string | null;
  slug: string;
  nombre: string;
  categoria: string;
  marca: string;
  modelo: string;
  anio: number | null;
  sector: string;
  capacidad: string;
  potencia_hp: number | null;
  peso_operativo_kg: number | null;
  imagen_url: string | null;
  galeria: string[];
  descripcion_corta: string;
  descripcion: string | null;
  estado: EstadoEquipo;
  destacado: boolean;
  especificaciones_json: EspecificacionTecnica;
  aplicaciones: string[];
}

// Una sola cadena: las columnas internas (precio_dia, etc.) no se piden
const COLUMNAS =
  "id, codigo, slug, nombre, categoria, marca, modelo, anio, sector, capacidad, potencia_hp, peso_operativo_kg, imagen_url, galeria, descripcion_corta, descripcion, estado, destacado, especificaciones_json, aplicaciones";

function aMaquinaria(fila: FilaMaquinaria): Maquinaria {
  const imagenPrincipal = fila.imagen_url || IMAGEN_SIN_FOTO;
  return {
    id: fila.id,
    codigo: fila.codigo ?? undefined,
    slug: fila.slug,
    nombre: fila.nombre,
    categoria: fila.categoria,
    marca: fila.marca,
    modelo: fila.modelo,
    año: fila.anio ?? 0,
    sector: fila.sector,
    capacidad: fila.capacidad,
    potenciaHp: Number(fila.potencia_hp ?? 0),
    pesoOperativoKg: fila.peso_operativo_kg ?? 0,
    imagenPrincipal,
    galeria: fila.galeria.length > 0 ? fila.galeria : [imagenPrincipal],
    descripcionCorta: fila.descripcion_corta,
    descripcionCompleta: fila.descripcion ?? "",
    disponible: fila.estado === "disponible",
    estado: fila.estado,
    destacado: fila.destacado,
    especificaciones: fila.especificaciones_json,
    aplicaciones: fila.aplicaciones,
  };
}

// cache() evita repetir la consulta dentro de una misma página
export const obtenerMaquinarias = cache(async (): Promise<Maquinaria[]> => {
  const { data, error } = await crearClientePublico()
    .from("maquinarias")
    .select(COLUMNAS)
    .eq("activo", true)
    .order("orden")
    .order("nombre")
    .overrideTypes<FilaMaquinaria[], { merge: false }>();

  if (error) {
    throw new Error(`No se pudo leer el catálogo de Supabase: ${error.message}`);
  }
  return data.map(aMaquinaria);
});

export async function obtenerMaquinariaPorSlug(slug: string) {
  const equipos = await obtenerMaquinarias();
  return equipos.find((equipo) => equipo.slug === slug);
}
