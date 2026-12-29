// Traduce entre la fila de "maquinarias" y los valores del formulario
import type { z } from "zod";
import { CLAVES_FICHA, type ClaveFicha, type DatosEquipo, esquemaEquipo } from "./esquema";
import type { FilaEquipo } from "./tipos";

const OPCIONALES: ClaveFicha[] = ["profundidadExcavacion", "velocidadDesplazamiento"];
const CLAVES = Object.keys(CLAVES_FICHA) as ClaveFicha[];

const texto = (valor: unknown) => (valor === null || valor === undefined ? "" : String(valor));

export function aFormulario(fila: FilaEquipo | null): DatosEquipo {
  const especificaciones = fila?.especificaciones_json ?? {};

  return {
    nombre: fila?.nombre ?? "",
    slug: fila?.slug ?? "",
    codigo: fila?.codigo ?? "",
    categoria: fila?.categoria ?? "",
    sector: fila?.sector ?? "",
    marca: fila?.marca ?? "",
    modelo: fila?.modelo ?? "",
    anio: texto(fila?.anio),
    capacidad: fila?.capacidad ?? "",
    potenciaHp: texto(fila?.potencia_hp),
    pesoOperativoKg: texto(fila?.peso_operativo_kg),
    descripcionCorta: fila?.descripcion_corta ?? "",
    descripcion: fila?.descripcion ?? "",
    estado: fila?.estado ?? "disponible",
    destacado: fila?.destacado ?? false,
    activo: fila?.activo ?? false,
    orden: texto(fila?.orden ?? 100),
    ficha: Object.fromEntries(
      CLAVES.map((clave) => [clave, texto(especificaciones[clave])])
    ) as DatosEquipo["ficha"],
    adicionales: Object.entries(especificaciones)
      .filter(([nombre]) => !(nombre in CLAVES_FICHA))
      .map(([nombre, valor]) => ({ nombre, valor: texto(valor) })),
    aplicaciones: (fila?.aplicaciones ?? []).join("\n"),
  };
}

export function aFila(datos: z.output<typeof esquemaEquipo>) {
  const especificaciones = Object.fromEntries([
    ...CLAVES.filter((clave) => datos.ficha[clave] || !OPCIONALES.includes(clave)).map(
      (clave) => [clave, datos.ficha[clave]]
    ),
    ...datos.adicionales.map(({ nombre, valor }) => [nombre, valor]),
  ]);

  return {
    nombre: datos.nombre,
    slug: datos.slug,
    // NULL y no "": la columna es única
    codigo: datos.codigo || null,
    categoria: datos.categoria,
    sector: datos.sector,
    marca: datos.marca,
    modelo: datos.modelo,
    anio: datos.anio,
    capacidad: datos.capacidad,
    potencia_hp: datos.potenciaHp,
    peso_operativo_kg: datos.pesoOperativoKg,
    descripcion_corta: datos.descripcionCorta,
    descripcion: datos.descripcion || null,
    estado: datos.estado,
    destacado: datos.destacado,
    activo: datos.activo,
    orden: datos.orden ?? 100,
    especificaciones_json: especificaciones,
    aplicaciones: datos.aplicaciones
      .split("\n")
      .map((linea) => linea.trim())
      .filter(Boolean),
  };
}
