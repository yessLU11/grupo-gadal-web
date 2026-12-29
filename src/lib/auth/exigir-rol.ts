import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { esFalloTemporal } from "@/lib/auth/errores";

export type Rol = "admin" | "comercial";

export interface Usuario {
  id: string;
  nombre: string;
  rol: Rol;
}

export type Acceso =
  | { estado: "ok"; usuario: Usuario }
  | { estado: "sin-sesion" }
  | { estado: "sin-perfil" }
  // No se pudo comprobar: ni se da acceso ni se cierra la sesión
  | { estado: "fallo" };

type ClienteSupabase = Awaited<ReturnType<typeof createClient>>;

export async function consultarPerfil(
  supabase: ClienteSupabase,
  id: string,
  correo?: string
): Promise<Acceso> {
  const { data, error } = await supabase
    .from("perfiles")
    .select("nombre, rol")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("No se pudo consultar el perfil:", error.message);
    return { estado: "fallo" };
  }
  if (data?.rol !== "admin" && data?.rol !== "comercial") {
    return { estado: "sin-perfil" };
  }
  return {
    estado: "ok",
    usuario: { id, rol: data.rol, nombre: data.nombre || correo || "Usuario" },
  };
}

// cache() hace una sola consulta por petición (layout y página)
export const consultarAcceso = cache(async (): Promise<Acceso> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (!data?.claims) {
    return { estado: esFalloTemporal(error) ? "fallo" : "sin-sesion" };
  }
  return consultarPerfil(supabase, data.claims.sub, data.claims.email);
});

// Llamar en cada página de /admin y al inicio de cada Server Action
export async function exigirRol(roles: Rol[]): Promise<Usuario> {
  const acceso = await consultarAcceso();

  if (acceso.estado === "sin-sesion") redirect("/login");
  if (acceso.estado === "sin-perfil") redirect("/login");
  if (acceso.estado === "fallo") {
    // Lo recoge app/admin/error.tsx, con opción de reintentar
    throw new Error("No se pudo comprobar el acceso");
  }
  if (!roles.includes(acceso.usuario.rol)) redirect("/admin");

  return acceso.usuario;
}
