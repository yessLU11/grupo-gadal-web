"use client";

import { useRef, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cambiarVisibilidad, eliminarEquipo, type Resultado } from "@/lib/equipos/acciones";

export function EliminarEquipo({
  id,
  nombre,
  activo,
}: {
  id: string;
  nombre: string;
  activo: boolean;
}) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [ocupado, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState("");

  const ejecutar = (accion: () => Promise<Resultado>, alTerminar?: () => void) => {
    setMensaje("");
    iniciar(async () => {
      try {
        const resultado = await accion();
        if (!resultado.ok) setMensaje(resultado.mensaje);
        else alTerminar?.();
      } catch (error) {
        unstable_rethrow(error);
        setMensaje("No pudimos conectar. Inténtalo de nuevo.");
      }
    });
  };

  return (
    <div className="mt-8 border-t border-zinc-200 pt-4">
      <Button variant="destructive" size="lg" onClick={() => dialogo.current?.showModal()}>
        Eliminar equipo
      </Button>

      <dialog
        ref={dialogo}
        aria-labelledby="titulo-eliminar"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-6 backdrop:bg-black/60"
      >
        <h2 id="titulo-eliminar" className="text-lg font-black">
          ¿Eliminar {nombre}?
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          {activo
            ? "Si solo quieres que no salga en la web, ocúltalo: conservas sus datos y fotos."
            : "El equipo ya está oculto y no sale en la web."}{" "}
          Eliminarlo borra los datos y las fotos, y no se puede deshacer.
        </p>
        {mensaje && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {mensaje}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2">
          {activo && (
            <Button
              size="lg"
              disabled={ocupado}
              onClick={() =>
                ejecutar(
                  () => cambiarVisibilidad(id, false),
                  () => {
                    dialogo.current?.close();
                    // El formulario guarda su propia copia de "publicado"
                    router.push("/admin/equipos");
                  }
                )
              }
            >
              Ocultar en la web
            </Button>
          )}
          <Button variant="destructive" size="lg" disabled={ocupado} onClick={() => ejecutar(() => eliminarEquipo(id))}>
            {ocupado ? "Un momento..." : "Eliminar definitivamente"}
          </Button>
          <Button variant="outline" size="lg" disabled={ocupado} onClick={() => dialogo.current?.close()}>
            Cancelar
          </Button>
        </div>
      </dialog>
    </div>
  );
}
