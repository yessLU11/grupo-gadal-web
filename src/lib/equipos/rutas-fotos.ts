// Relación entre las URL guardadas en la tabla y los archivos del bucket "flota"
export const BUCKET = "flota";
export const MAXIMO_FOTOS = 8;

const prefijoPublico = () =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "")}/storage/v1/object/public/${BUCKET}/`;

// Ruta en Storage solo si la foto está en la carpeta de ese equipo. Las de muestra
// (/images/...) y las externas devuelven null: no hay nada que borrar.
export function rutaEnStorage(url: string, id: string): string | null {
  const prefijo = `${prefijoPublico()}${id}/`;
  if (!url.startsWith(prefijo)) return null;

  const archivo = url.slice(prefijo.length);
  return /^[^/?#]+$/.test(archivo) && !archivo.includes("..")
    ? `${id}/${decodeURIComponent(archivo)}`
    : null;
}
