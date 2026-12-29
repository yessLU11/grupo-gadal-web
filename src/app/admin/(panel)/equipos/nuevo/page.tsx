import Link from "next/link";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { listarSugerencias } from "@/lib/equipos/consultas-panel";
import { aFormulario } from "@/lib/equipos/conversion";
import { SECTORES_SUGERIDOS } from "@/lib/equipos/esquema";
import { FormularioEquipo } from "../formulario-equipo";

export default async function PaginaNuevoEquipo() {
  await exigirRol(["admin"]);
  const { tipos, sectores } = await listarSugerencias();

  return (
    <div className="max-w-4xl">
      <Link href="/admin/equipos" className="text-sm font-bold hover:underline">
        ← Equipos
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-black">Nuevo equipo</h1>
      <FormularioEquipo
        id={null}
        inicial={aFormulario(null)}
        tipos={tipos}
        sectores={[...new Set([...SECTORES_SUGERIDOS, ...sectores])]}
      />
    </div>
  );
}
