import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { listarSugerencias, obtenerEquipoPanel } from "@/lib/equipos/consultas-panel";
import { aFormulario } from "@/lib/equipos/conversion";
import { SECTORES_SUGERIDOS } from "@/lib/equipos/esquema";
import { FormularioEquipo } from "../formulario-equipo";
import { GestorFotos } from "../gestor-fotos";
import { EliminarEquipo } from "../eliminar-equipo";
import { AvisoCreado } from "../aviso-creado";

export default async function PaginaEquipo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creado?: string }>;
}) {
  const usuario = await exigirRol(["admin", "comercial"]);
  const { id } = await params;
  const { creado } = await searchParams;
  const equipo = await obtenerEquipoPanel(id);
  if (!equipo) notFound();

  const { tipos, sectores } = await listarSugerencias();
  const soloLectura = usuario.rol !== "admin";

  return (
    <div className="max-w-4xl">
      <Link href="/admin/equipos" className="text-sm font-bold hover:underline">
        ← Equipos
      </Link>
      <h1 className="mt-2 text-2xl font-black">{equipo.nombre}</h1>
      <p className="mb-6 text-sm text-zinc-600">
        {equipo.activo ? "Publicado en la web" : "Oculto en la web"}
        {soloLectura && " · Solo lectura"}
      </p>
      {!soloLectura && (
        <AvisoCreado
          key={`aviso-${equipo.id}`}
          creado={creado === "1"}
          pendiente={!equipo.activo && equipo.galeria.length === 0}
        />
      )}
      <GestorFotos
        key={`fotos-${equipo.id}`}
        id={equipo.id}
        galeria={equipo.galeria}
        principal={equipo.imagen_url}
        soloLectura={soloLectura}
      />
      <FormularioEquipo
        key={equipo.id}
        id={equipo.id}
        inicial={aFormulario(equipo)}
        soloLectura={soloLectura}
        tipos={tipos}
        sectores={[...new Set([...SECTORES_SUGERIDOS, ...sectores])]}
      />
      {!soloLectura && (
        <EliminarEquipo id={equipo.id} nombre={equipo.nombre} activo={equipo.activo} />
      )}
    </div>
  );
}
