import { exigirRol } from "@/lib/auth/exigir-rol";

export default async function PaginaEquiposPanel() {
  await exigirRol(["admin", "comercial"]);

  return (
    <>
      <h1 className="text-2xl font-black">Equipos</h1>
      <p className="mt-1 text-sm text-zinc-600">Próximamente.</p>
    </>
  );
}
