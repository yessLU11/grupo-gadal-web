import { exigirRol } from "@/lib/auth/exigir-rol";
import { cerrarSesion } from "@/lib/auth/acciones";
import { NavegacionPanel } from "./navegacion-panel";

export default async function LayoutPanel({
  children,
}: {
  children: React.ReactNode;
}) {
  // Solo para mostrar el nombre: cada página vuelve a exigir el rol
  const usuario = await exigirRol(["admin", "comercial"]);

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-zinc-50">
      <aside className="bg-[#21272A] text-white p-4 md:w-64 md:shrink-0 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 md:flex-col md:items-start">
          <p className="font-black tracking-tight">
            GRUPO <span className="text-[#FAAE34]">GADAL</span>
          </p>
          <div className="min-w-0 text-right md:text-left">
            <p className="truncate text-sm font-semibold">{usuario.nombre}</p>
            <p className="text-xs capitalize text-zinc-400">{usuario.rol}</p>
          </div>
        </div>
        <NavegacionPanel />
        <form action={cerrarSesion} className="md:mt-auto">
          <button
            type="submit"
            className="w-full rounded-lg border border-white/20 px-4 py-2 text-sm font-bold hover:border-[#FAAE34] hover:text-[#FAAE34]"
          >
            Cerrar sesión
          </button>
        </form>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
