import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { obtenerClavesPublicas } from "@/lib/supabase/claves";
import { esFalloTemporal } from "@/lib/auth/errores";

// Renueva la sesión y manda a /login a quien no la tiene.
// Es solo un primer filtro: cada página y Server Action usa exigirRol().
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const cabeceras: Record<string, string> = {};
  const { url, clave } = obtenerClavesPublicas();

  const supabase = createServerClient(url, clave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          respuesta.cookies.set(name, value, options)
        );
        // Las cabeceras anticaché llegan solo en la primera escritura
        Object.assign(cabeceras, headers);
        Object.entries(cabeceras).forEach(([nombre, valor]) =>
          respuesta.headers.set(nombre, valor)
        );
      },
    },
  });

  // getClaims verifica la firma del token; no insertar código antes de esta llamada
  const { data, error } = await supabase.auth.getClaims();

  const { pathname, search } = request.nextUrl;
  const esPanel = pathname === "/admin" || pathname.startsWith("/admin/");
  // Las Server Actions (POST) se validan solas con exigirRol()
  const esLectura = request.method === "GET" || request.method === "HEAD";
  // Ante un fallo temporal no se decide aquí: la página ofrece reintentar
  if (!data?.claims && !esFalloTemporal(error) && esPanel && esLectura) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.search = "";
    destino.searchParams.set("destino", pathname + search);

    const redireccion = NextResponse.redirect(destino);
    respuesta.cookies.getAll().forEach((cookie) => redireccion.cookies.set(cookie));
    Object.entries(cabeceras).forEach(([nombre, valor]) =>
      redireccion.headers.set(nombre, valor)
    );
    return redireccion;
  }

  return respuesta;
}
