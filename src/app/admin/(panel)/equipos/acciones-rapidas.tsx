"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  cambiarDestacado,
  cambiarEstado,
  cambiarVisibilidad,
  type Resultado,
} from "@/lib/equipos/acciones";
import { ESTADOS } from "@/lib/equipos/esquema";
import type { ResumenEquipo } from "@/lib/equipos/tipos";
import { obtenerEstadoEquipo } from "@/lib/estado-equipo";

export function AccionesRapidas({ equipo }: { equipo: ResumenEquipo }) {
  const [ocupado, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState("");

  const ejecutar = (accion: () => Promise<Resultado>) => {
    setMensaje("");
    iniciar(async () => {
      try {
        const resultado = await accion();
        if (!resultado.ok) setMensaje(resultado.mensaje);
      } catch (error) {
        unstable_rethrow(error);
        setMensaje("No pudimos conectar. Inténtalo de nuevo.");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={`Estado de ${equipo.nombre}`}
        value={equipo.estado}
        disabled={ocupado}
        onChange={(e) => ejecutar(() => cambiarEstado(equipo.id, e.target.value))}
        className="h-7 rounded-md border border-zinc-300 bg-white px-2 text-xs disabled:opacity-50"
      >
        {ESTADOS.map((estado) => (
          <option key={estado} value={estado}>
            {obtenerEstadoEquipo({ estado, disponible: estado === "disponible" }).etiqueta}
          </option>
        ))}
      </select>
      <Button
        variant="outline"
        size="sm"
        disabled={ocupado}
        aria-pressed={equipo.destacado}
        onClick={() => ejecutar(() => cambiarDestacado(equipo.id, !equipo.destacado))}
      >
        {equipo.destacado ? "★ Destacado" : "☆ Destacar"}
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={ocupado}
        onClick={() => ejecutar(() => cambiarVisibilidad(equipo.id, !equipo.activo))}
      >
        {equipo.activo ? "Ocultar" : "Publicar"}
      </Button>
      {mensaje && (
        <p role="alert" className="w-full text-xs text-red-600">
          {mensaje}
        </p>
      )}
    </div>
  );
}
