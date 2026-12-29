"use server";

// Iniciar y cerrar sesión son las únicas acciones que no llevan exigirRol():
// deben funcionar para quien todavía no tiene (o ya no tiene) un rol.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { consultarPerfil } from "@/lib/auth/exigir-rol";
import { destinoSeguro } from "@/lib/auth/destino";
import { esFalloTemporal } from "@/lib/auth/errores";
import { esquemaAcceso } from "@/lib/auth/esquema-acceso";

type Resultado = { ok: true; destino: string } | { ok: false; mensaje: string };

// Ningún mensaje permite saber si un correo está registrado
const CREDENCIALES = "Correo o contraseña incorrectos";
const DEMASIADOS = "Demasiados intentos. Espera unos minutos y vuelve a probar.";
const SIN_CONEXION =
  "No pudimos conectar con el servicio de acceso. Inténtalo de nuevo en un momento.";
const SIN_ACCESO =
  "Tu cuenta no tiene acceso al panel. Pide al administrador que te asigne un rol.";
const RECHAZOS = ["invalid_credentials", "email_not_confirmed", "user_banned"];

export async function iniciarSesion(
  datos: unknown,
  destino: unknown
): Promise<Resultado> {
  const validos = esquemaAcceso.safeParse(datos);
  if (!validos.success) return { ok: false, mensaje: CREDENCIALES };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: validos.data.correo,
    password: validos.data.contrasena,
  });

  if (error) {
    if (error.status === 429) return { ok: false, mensaje: DEMASIADOS };
    if (!esFalloTemporal(error) && RECHAZOS.includes(error.code ?? "")) {
      return { ok: false, mensaje: CREDENCIALES };
    }
    console.error("Fallo al iniciar sesión:", error.code ?? error.name, error.status);
    return { ok: false, mensaje: SIN_CONEXION };
  }

  const acceso = await consultarPerfil(supabase, data.user.id);
  if (acceso.estado === "fallo") {
    return {
      ok: false,
      mensaje: "No pudimos comprobar tu acceso. Inténtalo de nuevo en un momento.",
    };
  }
  if (acceso.estado !== "ok") {
    await supabase.auth.signOut({ scope: "local" });
    return { ok: false, mensaje: SIN_ACCESO };
  }

  return { ok: true, destino: destinoSeguro(destino) };
}

export async function cerrarSesion() {
  const supabase = await createClient();
  // "local": solo este dispositivo
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    // Si Supabase no responde, se borran igualmente las cookies de este navegador
    const cookieStore = await cookies();
    cookieStore
      .getAll()
      .filter(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"))
      .forEach(({ name }) => cookieStore.delete(name));
  }

  redirect("/login");
}
