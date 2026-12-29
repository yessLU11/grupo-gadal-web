import { createClient } from "@supabase/supabase-js";

export function crearClientePublico() {
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !supabaseKey) {
    throw new Error('Faltan variables de entorno de Supabase (URL o clave pública).');
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseKey,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}