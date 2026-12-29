"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { actualizarCotizacion, type ResultadoPanel } from "@/lib/cotizaciones/acciones-panel";
import { ESTADOS_COTIZACION } from "@/lib/cotizaciones/panel";

export function GestionCotizacion({
  id,
  estado,
  total,
}: {
  id: string;
  estado: string;
  total: number | null;
}) {
  const [nuevoEstado, setNuevoEstado] = useState(estado);
  const [nuevoTotal, setNuevoTotal] = useState(total === null ? "" : String(total));
  const [resultado, setResultado] = useState<ResultadoPanel | null>(null);
  const [guardando, iniciar] = useTransition();

  const guardar = (evento: React.FormEvent) => {
    evento.preventDefault();
    setResultado(null);
    iniciar(async () => {
      try {
        setResultado(await actualizarCotizacion({ id, estado: nuevoEstado, total: nuevoTotal }));
      } catch {
        setResultado({ ok: false, mensaje: "No se pudo guardar. Revisa tu conexión." });
      }
    });
  };

  return (
    <form onSubmit={guardar} className="flex flex-wrap items-end gap-3">
      <div>
        <Label htmlFor="estado" className="mb-2 block">
          Estado
        </Label>
        <select
          id="estado"
          value={nuevoEstado}
          onChange={(e) => setNuevoEstado(e.target.value)}
          className="h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm"
        >
          {Object.entries(ESTADOS_COTIZACION).map(([clave, texto]) => (
            <option key={clave} value={clave}>
              {texto}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="total" className="mb-2 block">
          Total estimado (S/)
        </Label>
        <Input
          id="total"
          inputMode="decimal"
          value={nuevoTotal}
          onChange={(e) => setNuevoTotal(e.target.value)}
          placeholder="Sin definir"
          className="w-40"
        />
      </div>
      <Button type="submit" size="lg" disabled={guardando}>
        {guardando ? "Guardando…" : "Guardar"}
      </Button>
      {resultado && (
        <p
          role={resultado.ok ? "status" : "alert"}
          className={`w-full text-sm ${resultado.ok ? "text-emerald-700" : "text-red-700"}`}
        >
          {resultado.ok ? "Cambios guardados." : resultado.mensaje}
        </p>
      )}
    </form>
  );
}
