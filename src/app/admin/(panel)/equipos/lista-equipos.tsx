"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { obtenerEstadoEquipo } from "@/lib/estado-equipo";
import { ESTADOS } from "@/lib/equipos/esquema";
import type { ResumenEquipo } from "@/lib/equipos/tipos";
import { AccionesRapidas } from "./acciones-rapidas";

const SIN_FOTO = "/images/maquinaria/sin-foto.svg";
const CLASE_SELECT = "h-11 rounded-md border border-zinc-300 bg-white px-3 text-sm";

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const etiquetaEstado = (estado: ResumenEquipo["estado"]) =>
  obtenerEstadoEquipo({ estado, disponible: estado === "disponible" }).etiqueta;

function Filtro({
  etiqueta,
  valor,
  opciones,
  alCambiar,
}: {
  etiqueta: string;
  valor: string;
  opciones: [string, string][];
  alCambiar: (valor: string) => void;
}) {
  return (
    <select
      aria-label={etiqueta}
      value={valor}
      onChange={(e) => alCambiar(e.target.value)}
      className={CLASE_SELECT}
    >
      <option value="">{etiqueta}: todos</option>
      {opciones.map(([clave, texto]) => (
        <option key={clave} value={clave}>
          {texto}
        </option>
      ))}
    </select>
  );
}

export function ListaEquipos({
  equipos,
  esAdmin,
}: {
  equipos: ResumenEquipo[];
  esAdmin: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState("");
  const [sector, setSector] = useState("");
  const [estado, setEstado] = useState("");
  const [visibilidad, setVisibilidad] = useState("");

  const opciones = (valores: string[]): [string, string][] =>
    [...new Set(valores.filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "es"))
      .map((v) => [v, v]);

  const termino = normalizar(busqueda.trim());
  const visibles = equipos.filter(
    (e) =>
      (!termino || normalizar(`${e.nombre} ${e.codigo ?? ""}`).includes(termino)) &&
      (!tipo || e.categoria === tipo) &&
      (!sector || e.sector === sector) &&
      (!estado || e.estado === estado) &&
      (!visibilidad || e.activo === (visibilidad === "publicado"))
  );

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        <Input
          type="search"
          aria-label="Buscar por nombre o código"
          placeholder="Buscar por nombre o código"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="w-full sm:w-64"
        />
        <Filtro etiqueta="Tipo" valor={tipo} alCambiar={setTipo} opciones={opciones(equipos.map((e) => e.categoria))} />
        <Filtro etiqueta="Sector" valor={sector} alCambiar={setSector} opciones={opciones(equipos.map((e) => e.sector))} />
        <Filtro etiqueta="Estado" valor={estado} alCambiar={setEstado} opciones={ESTADOS.map((e) => [e, etiquetaEstado(e)])} />
        <Filtro
          etiqueta="Visibilidad"
          valor={visibilidad}
          alCambiar={setVisibilidad}
          opciones={[
            ["publicado", "Publicados"],
            ["oculto", "Ocultos"],
          ]}
        />
      </div>

      {visibles.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-600">No hay equipos que coincidan.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {visibles.map((equipo) => (
            <li
              key={equipo.id}
              className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Image
                  src={equipo.imagen_url || SIN_FOTO}
                  alt=""
                  width={80}
                  height={60}
                  className="h-15 w-20 shrink-0 rounded-md bg-zinc-100 object-cover"
                />
                <div className="min-w-0">
                  <Link href={`/admin/equipos/${equipo.id}`} className="block truncate font-bold hover:underline">
                    {equipo.nombre}
                  </Link>
                  <p className="truncate text-xs text-zinc-600">
                    {[equipo.codigo || "Sin código", equipo.categoria, equipo.sector]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={equipo.activo ? "ambar" : "oscuro"}>
                  {equipo.activo ? "Publicado" : "Oculto"}
                </Badge>
                {esAdmin ? (
                  <AccionesRapidas equipo={equipo} />
                ) : (
                  <>
                    <Badge variant="outline">{etiquetaEstado(equipo.estado)}</Badge>
                    {equipo.destacado && <Badge variant="outline">Destacado</Badge>}
                  </>
                )}
                <Link
                  href={`/admin/equipos/${equipo.id}`}
                  className="text-sm font-bold underline-offset-2 hover:underline"
                >
                  {esAdmin ? "Editar" : "Ver"}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
