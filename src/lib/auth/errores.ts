import { isAuthRetryableFetchError } from "@supabase/supabase-js";

// Fallos de red, del servidor o por límite de peticiones: vale la pena reintentar
export function esFalloTemporal(error: unknown) {
  if (isAuthRetryableFetchError(error)) return true;
  const estado = (error as { status?: number } | null)?.status;
  return estado === 429 || (estado !== undefined && estado >= 500);
}
