import { exigirRol } from "@/lib/auth/exigir-rol";
import { listarEquiposPanel } from "@/lib/equipos/consultas-panel";
import { ListaEquipos } from "./lista-equipos";

export default async function PaginaEquiposPanel() {
  const usuario = await exigirRol(["admin", "comercial"]);
  const equipos = await listarEquiposPanel();

  return (
    <>
      <h1 className="text-2xl font-black">Equipos</h1>
      <p className="mt-1 text-sm text-zinc-600">
        {equipos.length} equipos en la flota.
        {usuario.rol !== "admin" && " Tu rol permite consultarlos, no editarlos."}
      </p>
      <ListaEquipos equipos={equipos} esAdmin={usuario.rol === "admin"} />
    </>
  );
}
