import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { listarEquiposPanel } from "@/lib/equipos/consultas-panel";
import { ListaEquipos } from "./lista-equipos";

export default async function PaginaEquiposPanel({
  searchParams,
}: {
  searchParams: Promise<{ eliminado?: string }>;
}) {
  const usuario = await exigirRol(["admin", "comercial"]);
  const equipos = await listarEquiposPanel();
  const { eliminado } = await searchParams;
  // Solo se muestra una carpeta con forma de id
  const carpetaPendiente = /^[0-9a-f-]{36}$/i.test(eliminado ?? "") ? eliminado : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black">Equipos</h1>
        {usuario.rol === "admin" && (
          <Link href="/admin/equipos/nuevo" className={buttonVariants({ size: "lg" })}>
            Nuevo equipo
          </Link>
        )}
      </div>
      <p className="mt-1 text-sm text-zinc-600">
        {equipos.length} equipos en la flota.
        {usuario.rol !== "admin" && " Tu rol permite consultarlos, no editarlos."}
      </p>
      {eliminado === "ok" && (
        <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          Equipo y archivos eliminados.
        </p>
      )}
      {carpetaPendiente && (
        <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          El equipo se eliminó, pero no se pudieron borrar todos sus archivos. Revisa la carpeta
          flota/{carpetaPendiente}/ en Supabase Storage.
        </p>
      )}
      <ListaEquipos equipos={equipos} esAdmin={usuario.rol === "admin"} />
    </>
  );
}
