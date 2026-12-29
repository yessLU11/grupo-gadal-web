const BASE = "http://interno.invalid";

// Solo se vuelve a rutas internas del panel tras iniciar sesión
export function destinoSeguro(valor: unknown): string {
  if (typeof valor !== "string" || !valor.startsWith("/")) return "/admin";

  const { origin, pathname, search } = new URL(valor, BASE);
  const esDelPanel = pathname === "/admin" || pathname.startsWith("/admin/");
  return origin === BASE && esDelPanel ? pathname + search : "/admin";
}
