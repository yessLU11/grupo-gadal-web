import type { NextRequest } from "next/server";
import { actualizarSesion } from "@/lib/supabase/proxy";

export function proxy(request: NextRequest) {
  return actualizarSesion(request);
}

// Solo el panel y el acceso: el catálogo público sigue siendo estático
export const config = {
  matcher: ["/admin/:path*", "/login"],
};
