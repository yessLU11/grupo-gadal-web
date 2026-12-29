import { createBrowserClient } from "@supabase/ssr";
import { obtenerClavesPublicas } from "@/lib/supabase/claves";

// Cliente del navegador, con la sesión del usuario: todo pasa por RLS
export function createClient() {
  const { url, clave } = obtenerClavesPublicas();
  return createBrowserClient(url, clave);
}
