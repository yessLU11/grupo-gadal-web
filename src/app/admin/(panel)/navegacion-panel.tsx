"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ENLACES = [
  { nombre: "Inicio", ruta: "/admin" },
  { nombre: "Equipos", ruta: "/admin/equipos" },
  { nombre: "Cotizaciones", ruta: "/admin/cotizaciones" },
];

export function NavegacionPanel() {
  const pathname = usePathname();

  return (
    <nav aria-label="Menú del panel" className="flex gap-1 overflow-x-auto md:flex-col">
      {ENLACES.map(({ nombre, ruta }) => {
        const activo =
          ruta === "/admin" ? pathname === ruta : pathname.startsWith(ruta);
        return (
          <Link
            key={ruta}
            href={ruta}
            aria-current={activo ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
              activo ? "bg-[#FAAE34] text-[#21272A]" : "text-zinc-300 hover:bg-white/10"
            }`}
          >
            {nombre}
          </Link>
        );
      })}
    </nav>
  );
}
