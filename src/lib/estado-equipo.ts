// src/lib/estado-equipo.ts
// Traduce la disponibilidad de un equipo a textos y estilos para la interfaz

import type { EstadoEquipo, Maquinaria } from "@/types";

interface PresentacionEstado {
  etiqueta: string;
  etiquetaDetalle: string;
  claseFondo: string;
}

const PRESENTACION_ESTADOS: Record<EstadoEquipo, PresentacionEstado> = {
  disponible: {
    etiqueta: "Disponible",
    etiquetaDetalle: "Disponible para Despacho",
    claseFondo: "bg-emerald-600",
  },
  mantenimiento: {
    etiqueta: "En mantenimiento",
    etiquetaDetalle: "En Mantenimiento",
    claseFondo: "bg-orange-700",
  },
  alquilado: {
    etiqueta: "Alquilado",
    etiquetaDetalle: "Actualmente Alquilado",
    claseFondo: "bg-red-600",
  },
  reservado: {
    etiqueta: "Reservado",
    etiquetaDetalle: "Reservado",
    claseFondo: "bg-blue-600",
  },
};

const NO_DISPONIBLE: PresentacionEstado = {
  etiqueta: "No disponible",
  etiquetaDetalle: "No Disponible",
  claseFondo: "bg-zinc-600",
};

export function obtenerEstadoEquipo({
  estado,
  disponible,
}: Pick<Maquinaria, "estado" | "disponible">) {
  // Un estado específico (mantenimiento, alquilado, reservado) siempre manda
  if (estado && estado !== "disponible") {
    return { ...PRESENTACION_ESTADOS[estado], estaDisponible: false };
  }

  // Sin estado específico decide el booleano: nunca se anuncia como disponible si es false
  return disponible
    ? { ...PRESENTACION_ESTADOS.disponible, estaDisponible: true }
    : { ...NO_DISPONIBLE, estaDisponible: false };
}
