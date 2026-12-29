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

export default async function PaginaPanel() {
  await exigirRol(["admin", "comercial"]);
  const conteos = await contarEquipos();
  const total = conteos.reduce((suma, c) => suma + c.total, 0);

  return (
    <>
      <h1 className="text-2xl font-black">Equipos por estado</h1>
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
