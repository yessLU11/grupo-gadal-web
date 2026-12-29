import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { listarEquiposPanel } from "@/lib/equipos/consultas-panel";
import { ListaEquipos } from "./lista-equipos";

export default async function PaginaEquiposPanel() {
  const usuario = await exigirRol(["admin", "comercial"]);
  const equipos = await listarEquiposPanel();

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
      <ListaEquipos equipos={equipos} esAdmin={usuario.rol === "admin"} />
    </>
  );
}
