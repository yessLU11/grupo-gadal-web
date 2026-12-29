import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { consultarAcceso } from "@/lib/auth/exigir-rol";
import { destinoSeguro } from "@/lib/auth/destino";
import { cerrarSesion } from "@/lib/auth/acciones";
import { FormularioAcceso } from "./formulario-acceso";

export const metadata: Metadata = {
  title: "Acceso al panel | GRUPO GADAL",
  robots: { index: false, follow: false },
};

interface Props {
  searchParams: Promise<{ destino?: string | string[] }>;
}

export default async function PaginaAcceso({ searchParams }: Props) {
  const { destino } = await searchParams;
  const acceso = await consultarAcceso();

  // Solo se salta el formulario con sesión y perfil válido
  if (acceso.estado === "ok") redirect(destinoSeguro(destino));

  return (
    <main className="flex-1 flex items-center justify-center bg-[#21272A] px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 sm:p-8 shadow-2xl border-t-4 border-[#FAAE34]">
        <img src="/logo-gadal.png" alt="GRUPO GADAL" className="mx-auto h-14 w-auto rounded-md bg-black p-1" />
        <h1 className="mt-5 mb-6 text-center text-xl font-black">Acceso al panel</h1>

        {acceso.estado === "sin-perfil" && (
          <div role="alert" className="mb-5 rounded-lg bg-amber-50 p-3 text-sm">
            <p>Tu cuenta no tiene acceso al panel. Pide al administrador que te asigne un rol.</p>
            <form action={cerrarSesion}>
              <button type="submit" className="mt-2 font-bold underline">
                Cerrar sesión
              </button>
            </form>
          </div>
        )}
        {acceso.estado === "fallo" && (
          <div role="alert" className="mb-5 rounded-lg bg-amber-50 p-3 text-sm">
            <p>No pudimos comprobar tu acceso. Puede ser un fallo temporal.</p>
            <form action="/login">
              <input type="hidden" name="destino" value={destinoSeguro(destino)} />
              <button type="submit" className="mt-2 font-bold underline">
                Reintentar
              </button>
            </form>
          </div>
        )}

        <FormularioAcceso destino={destinoSeguro(destino)} />
      </div>
    </main>
  );
}
