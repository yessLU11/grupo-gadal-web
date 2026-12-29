import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { obtenerClavesPublicas } from "@/lib/supabase/claves";

// Cliente con la sesión del usuario: las consultas pasan por RLS.
// Se crea uno nuevo en cada petición.
export async function createClient() {
  const cookieStore = await cookies();
  const { url, clave } = obtenerClavesPublicas();

  return createServerClient(url, clave, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Los Server Components no pueden escribir cookies; las renueva el proxy
        }
      },
    },
  });
}
