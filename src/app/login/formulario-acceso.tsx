"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { iniciarSesion } from "@/lib/auth/acciones";
import { esquemaAcceso, type DatosAcceso } from "@/lib/auth/esquema-acceso";

export function FormularioAcceso({ destino }: { destino: string }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState("");
  const [entrando, setEntrando] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosAcceso>({
    resolver: zodResolver(esquemaAcceso),
    defaultValues: { correo: "", contrasena: "" },
  });

  const enviar = handleSubmit(async (datos) => {
    setMensaje("");
    try {
      const resultado = await iniciarSesion(datos, destino);
      if (resultado.ok) {
        setEntrando(true);
        router.replace(resultado.destino);
      } else {
        setMensaje(resultado.mensaje);
      }
    } catch {
      setMensaje("No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.");
    }
  });

  const ocupado = isSubmitting || entrando;

  return (
    // method="post": si el JavaScript aún no cargó, la contraseña no va en la URL
    <form method="post" onSubmit={enviar} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="correo">Correo</Label>
        <Input id="correo" type="email" autoComplete="username" aria-invalid={!!errors.correo} {...register("correo")} />
        {errors.correo && <p className="text-xs text-red-600">{errors.correo.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contrasena">Contraseña</Label>
        <Input id="contrasena" type="password" autoComplete="current-password" aria-invalid={!!errors.contrasena} {...register("contrasena")} />
        {errors.contrasena && <p className="text-xs text-red-600">{errors.contrasena.message}</p>}
      </div>

      {mensaje && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {mensaje}
        </p>
      )}

      <button
        type="submit"
        disabled={ocupado}
        className="w-full h-11 rounded-lg bg-[#FAAE34] text-sm font-black text-[#21272A] transition-colors hover:bg-[#e99e28] disabled:opacity-60"
      >
        {ocupado ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}
