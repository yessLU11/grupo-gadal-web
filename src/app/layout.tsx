import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { obtenerMaquinarias } from "@/lib/consultas/maquinarias";
import { BarraContacto } from "@/components/BarraContacto";
import { BarraNavegacion } from "@/components/BarraNavegacion";
import { PiePagina } from "@/components/PiePagina";
import { BotonWhatsApp } from "@/components/BotonWhatsApp";
import { NotificacionCotizarFlotante } from "@/components/NotificacionCotizarFlotante";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GRUPO GADAL | Alquiler de Maquinaria Pesada B2B en el Perú",
  description:
    "Flota moderna de maquinaria pesada para minería, obras viales y construcción. Soporte técnico en obra y cobertura a nivel nacional.",
};

// El botón de WhatsApp solo necesita estos datos. Si Supabase falla,
// usa el mensaje general y el resto de la web sigue funcionando.
async function obtenerResumenEquipos() {
  try {
    const equipos = await obtenerMaquinarias();
    return equipos.map(({ slug, nombre, modelo }) => ({ slug, nombre, modelo }));
  } catch {
    return [];
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const equipos = await obtenerResumenEquipos();

  return (
    <html lang="es" className={`${inter.variable} h-full antialiased`}>
      <body className={`${inter.className} min-h-full flex flex-col font-sans bg-white text-[#21272A]`}>
        <BarraContacto />
        <BarraNavegacion />
        <main className="flex-1">{children}</main>
        <PiePagina />
        <BotonWhatsApp equipos={equipos} />
        <NotificacionCotizarFlotante />
      </body>
    </html>
  );
}
