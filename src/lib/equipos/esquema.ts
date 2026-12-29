// Validación y constantes compartidas entre el formulario y las Server Actions
import { z } from "zod";
import type { EstadoEquipo, SectorIndustria } from "@/types";

export const ESTADOS: EstadoEquipo[] = ["disponible", "reservado", "alquilado", "mantenimiento"];

export const SECTORES_SUGERIDOS: SectorIndustria[] = [
  "Minería",
  "Construcción",
  "Movimiento de Tierras",
  "Obras Viales",
];

// Claves de EspecificacionTecnica, con la etiqueta que usa la ficha pública
export const CLAVES_FICHA = {
  motor: "Modelo de Motor",
  potenciaBruta: "Potencia Bruta",
  pesoOperativo: "Peso Operativo",
  capacidadCuchara: "Capacidad de Cuchara / Tolva",
  profundidadExcavacion: "Profundidad de Excavación",
  velocidadDesplazamiento: "Velocidad Máxima",
  combustible: "Tipo de Combustible",
  dimensionesTransporte: "Dimensiones para Transporte",
} as const;

export type ClaveFicha = keyof typeof CLAVES_FICHA;

export function generarSlug(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const texto = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);
const obligatorio = (mensaje: string, max: number) => texto(max).min(1, mensaje);

// Los campos numéricos llegan como texto; vacío significa "sin dato"
const numero = (min: number, max: number, decimales: number) =>
  z
    .string()
    .trim()
    .transform((valor) => (valor === "" ? null : Number(valor.replace(",", "."))))
    .refine(
      (n) =>
        n === null ||
        (Number.isFinite(n) && n >= min && n <= max && Number(n.toFixed(decimales)) === n),
      decimales
        ? `Escribe un número entre ${min} y ${max}`
        : `Escribe un número entero entre ${min} y ${max}`
    );

const ficha = z.object(
  Object.fromEntries(Object.keys(CLAVES_FICHA).map((clave) => [clave, texto(200)])) as Record<
    ClaveFicha,
    z.ZodString
  >
);

export const esquemaEquipo = z.object({
  nombre: obligatorio("Escribe el nombre", 150),
  slug: obligatorio("Escribe el slug", 150).regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "Solo minúsculas, números y guiones, sin espacios ni tildes"
  ),
  codigo: texto(40),
  categoria: obligatorio("Escribe el tipo de equipo", 80),
  sector: texto(80),
  marca: texto(80),
  modelo: texto(80),
  anio: numero(1950, 2100, 0),
  capacidad: texto(80),
  // 0 equivale a "sin dato": no se guardan ceros
  potenciaHp: numero(0, 9999999, 1).transform((n) => n || null),
  pesoOperativoKg: numero(0, 2000000000, 0).transform((n) => n || null),
  descripcionCorta: texto(300),
  descripcion: texto(5000),
  estado: z.enum(["disponible", "reservado", "alquilado", "mantenimiento"]),
  destacado: z.boolean(),
  activo: z.boolean(),
  orden: numero(0, 100000, 0),
  ficha,
  adicionales: z
    .array(
      z.object({
        nombre: obligatorio("Escribe el nombre del campo", 60),
        valor: obligatorio("Escribe el valor", 200),
      })
    )
    .max(30, "Máximo 30 campos adicionales")
    .superRefine((filas, contexto) => {
      const usados = new Set(
        [...Object.keys(CLAVES_FICHA), ...Object.values(CLAVES_FICHA), "__proto__"].map((n) =>
          n.toLowerCase()
        )
      );
      filas.forEach(({ nombre }, i) => {
        const clave = nombre.trim().toLowerCase();
        if (usados.has(clave)) {
          contexto.addIssue({
            code: z.ZodIssueCode.custom,
            path: [i, "nombre"],
            message: "Ese campo ya existe en la ficha",
          });
        }
        usados.add(clave);
      });
    }),
  // Una aplicación por línea
  aplicaciones: texto(3000),
});

export type DatosEquipo = z.input<typeof esquemaEquipo>;
