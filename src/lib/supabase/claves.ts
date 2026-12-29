// URL y clave pública del proyecto. Nunca usar aquí la clave service_role.
export function obtenerClavesPublicas() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !clave) {
    throw new Error("Faltan variables de entorno de Supabase (URL o clave pública).");
  }
  return { url, clave };
}
