import type { EspecificacionTecnica, EstadoEquipo } from "@/types";

// Fila de "maquinarias" tal como la usa el panel. precio_dia no se lee ni se edita.
export interface FilaEquipo {
  id: string;
  codigo: string | null;
  slug: string;
  nombre: string;
  categoria: string;
  sector: string;
  marca: string;
  modelo: string;
  anio: number | null;
  capacidad: string;
  potencia_hp: number | null;
  peso_operativo_kg: number | null;
  descripcion_corta: string;
  descripcion: string | null;
  estado: EstadoEquipo;
  destacado: boolean;
  activo: boolean;
  orden: number;
  especificaciones_json: Partial<EspecificacionTecnica>;
  aplicaciones: string[];
  imagen_url: string | null;
  galeria: string[];
}

export type ResumenEquipo = Pick<
  FilaEquipo,
  | "id"
  | "codigo"
  | "slug"
  | "nombre"
  | "categoria"
  | "sector"
  | "estado"
  | "destacado"
  | "activo"
  | "imagen_url"
>;
