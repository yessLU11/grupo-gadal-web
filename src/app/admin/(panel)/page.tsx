import Link from "next/link";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { obtenerEstadoEquipo } from "@/lib/estado-equipo";
import { createClient } from "@/lib/supabase/server";
import type { EstadoEquipo } from "@/types";

const ESTADOS: EstadoEquipo[] = ["disponible", "reservado", "alquilado", "mantenimiento"];

// Con la sesión del usuario: RLS permite al personal contar también los ocultos
async function contarEquipos() {
  const supabase = await createClient();

  return Promise.all(
    ESTADOS.map(async (estado) => {
      const { count, error } = await supabase
        .from("maquinarias")
        .select("id", { count: "exact", head: true })
        .eq("estado", estado);

      if (error || count === null) {
        throw new Error(`No se pudieron contar los equipos: ${error?.message}`);
      }
      return { estado, total: count };
    })
  );
}

async function contarPendientes() {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("cotizaciones")
    .select("id", { count: "exact", head: true })
    .eq("estado", "pendiente");

  if (error || count === null) {
    throw new Error(`No se pudieron contar las cotizaciones: ${error?.code}`);
  }
  return count;
}

export default async function PaginaPanel() {
  await exigirRol(["admin", "comercial"]);
  const [conteos, pendientes] = await Promise.all([contarEquipos(), contarPendientes()]);
  const total = conteos.reduce((suma, c) => suma + c.total, 0);

  return (
    <>
      <h1 className="text-2xl font-black">Cotizaciones</h1>
      <Link
        href="/admin/cotizaciones?estado=pendiente"
        className="mt-3 mb-8 block max-w-xs rounded-xl border border-zinc-200 bg-white p-4 hover:border-[#FAAE34]"
      >
        <span className="text-sm font-semibold text-zinc-600">Pendientes de atender</span>
        <span className="mt-2 block text-3xl font-black">{pendientes}</span>
      </Link>

      <h2 className="text-2xl font-black">Equipos por estado</h2>
      <p className="mt-1 text-sm text-zinc-600">
        {total} equipos en total, incluidos los ocultos en la web.
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {conteos.map(({ estado, total }) => {
          const { etiqueta, claseFondo } = obtenerEstadoEquipo({
            estado,
            disponible: estado === "disponible",
          });
          return (
            <li key={estado} className="rounded-xl border border-zinc-200 bg-white p-4">
              <span className="flex items-center gap-2 text-sm font-semibold text-zinc-600">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${claseFondo}`} />
                {etiqueta}
              </span>
              <span className="mt-2 block text-3xl font-black">{total}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
