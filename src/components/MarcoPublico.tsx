// Barra de contacto, menú, pie y avisos flotantes de la web pública
import { obtenerMaquinarias } from "@/lib/consultas/maquinarias";
import { BarraContacto } from "@/components/BarraContacto";
import { BarraNavegacion } from "@/components/BarraNavegacion";
import { PiePagina } from "@/components/PiePagina";
import { BotonWhatsApp } from "@/components/BotonWhatsApp";
import { NotificacionCotizarFlotante } from "@/components/NotificacionCotizarFlotante";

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

export async function MarcoPublico({ children }: { children: React.ReactNode }) {
  const equipos = await obtenerResumenEquipos();

  return (
    <>
      <BarraContacto />
      <BarraNavegacion />
      <main className="flex-1">{children}</main>
      <PiePagina />
      <BotonWhatsApp equipos={equipos} />
      <NotificacionCotizarFlotante />
    </>
  );
}
