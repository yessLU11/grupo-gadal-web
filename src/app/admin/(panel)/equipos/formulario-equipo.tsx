"use client";

import { useState } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { guardarEquipo } from "@/lib/equipos/acciones";
import {
  CLAVES_FICHA,
  ESTADOS,
  esquemaEquipo,
  generarSlug,
  type ClaveFicha,
  type DatosEquipo,
} from "@/lib/equipos/esquema";
import { obtenerEstadoEquipo } from "@/lib/estado-equipo";

interface Props {
  id: string | null;
  inicial: DatosEquipo;
  soloLectura?: boolean;
  tipos: string[];
  sectores: string[];
}

function Campo({
  id,
  etiqueta,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-bold">{titulo}</h2>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">{children}</CardContent>
    </Card>
  );
}

export function FormularioEquipo({ id, inicial, soloLectura, tipos, sectores }: Props) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<{ error: boolean; texto: string } | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<DatosEquipo>({
    // raw: el servidor recibe el texto y lo valida con el mismo esquema
    resolver: zodResolver(esquemaEquipo, undefined, { raw: true }),
    defaultValues: inicial,
  });
  const adicionales = useFieldArray({ control, name: "adicionales" });
  const slug = useWatch({ control, name: "slug" });

  // "inicial" es lo guardado en la base
  const cambiaEnlacePublico = id !== null && inicial.activo && slug !== inicial.slug;

  const enviar = handleSubmit(
    async (datos) => {
      setMensaje(null);
      try {
        const resultado = await guardarEquipo(id, datos);
        if (!resultado.ok) {
          if (resultado.campo) {
            setError(resultado.campo, { message: resultado.mensaje }, { shouldFocus: true });
          }
          setMensaje({ error: true, texto: resultado.mensaje });
        } else if (id === null) {
          router.replace(`/admin/equipos/${resultado.id}?creado=1`);
        } else {
          reset(datos);
          setMensaje({ error: false, texto: "Cambios guardados." });
        }
      } catch (error) {
        unstable_rethrow(error);
        setMensaje({ error: true, texto: "No pudimos conectar. Inténtalo de nuevo." });
      }
    },
    () => setMensaje({ error: true, texto: "Revisa los campos marcados." })
  );

  // Campo de texto simple
  const entrada = (
    nombre: Exclude<keyof DatosEquipo, "ficha" | "adicionales" | "destacado" | "activo">,
    etiqueta: string,
    extra?: React.InputHTMLAttributes<HTMLInputElement>
  ) => (
    <Campo id={nombre} etiqueta={etiqueta} error={errors[nombre]?.message}>
      <Input id={nombre} aria-invalid={!!errors[nombre]} {...extra} {...register(nombre)} />
    </Campo>
  );

  return (
    <form method="post" onSubmit={enviar} noValidate>
      <fieldset disabled={soloLectura} className="space-y-4">
        <Seccion titulo="Datos generales">
          <Campo id="nombre" etiqueta="Nombre" error={errors.nombre?.message}>
            <Input
              id="nombre"
              aria-invalid={!!errors.nombre}
              {...register("nombre", {
                onChange: (e) => {
                  // En un equipo nuevo, el slug sigue al nombre hasta que se edite a mano
                  if (id === null && !dirtyFields.slug) setValue("slug", generarSlug(e.target.value));
                },
              })}
            />
          </Campo>
          <Campo id="slug" etiqueta="Slug (dirección de la ficha)" error={errors.slug?.message}>
            <div className="flex gap-2">
              <Input
                id="slug"
                aria-invalid={!!errors.slug}
                {...register("slug")}
              />
              {!soloLectura && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={(e) => {
                    const nombre = (e.currentTarget.form?.elements.namedItem("nombre") as HTMLInputElement).value;
                    setValue("slug", generarSlug(nombre), { shouldDirty: true });
                  }}
                >
                  Generar
                </Button>
              )}
            </div>
            <p className="text-xs text-zinc-500">/equipos/{slug}</p>
            {cambiaEnlacePublico && (
              <p role="alert" className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                Este equipo está publicado. Si cambias el slug, el enlace anterior
                (/equipos/{inicial.slug}) dejará de funcionar.
              </p>
            )}
          </Campo>
          {entrada("codigo", "Código")}
          {entrada("categoria", "Tipo de equipo", { list: "lista-tipos" })}
          {entrada("sector", "Sector", { list: "lista-sectores" })}
          {entrada("marca", "Marca")}
          {entrada("modelo", "Modelo")}
          {entrada("anio", "Año", { inputMode: "numeric" })}
          {entrada("capacidad", "Capacidad (ej. 36 Toneladas)")}
          {entrada("potenciaHp", "Potencia (HP)", { inputMode: "decimal" })}
          {entrada("pesoOperativoKg", "Peso operativo (kg)", { inputMode: "numeric" })}
          {entrada("orden", "Orden en el catálogo (menor aparece antes)", { inputMode: "numeric" })}
          <datalist id="lista-tipos">
            {tipos.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <datalist id="lista-sectores">
            {sectores.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Seccion>

        <Seccion titulo="Descripción">
          <div className="space-y-4 sm:col-span-2">
            <Campo id="descripcionCorta" etiqueta="Descripción corta" error={errors.descripcionCorta?.message}>
              <Textarea id="descripcionCorta" {...register("descripcionCorta")} />
            </Campo>
            <Campo id="descripcion" etiqueta="Descripción completa" error={errors.descripcion?.message}>
              <Textarea id="descripcion" rows={6} {...register("descripcion")} />
            </Campo>
            <Campo id="aplicaciones" etiqueta="Aplicaciones en obra (una por línea)" error={errors.aplicaciones?.message}>
              <Textarea id="aplicaciones" {...register("aplicaciones")} />
            </Campo>
          </div>
        </Seccion>

        <Seccion titulo="Ficha técnica">
          {(Object.entries(CLAVES_FICHA) as [ClaveFicha, string][]).map(([clave, etiqueta]) => (
            <Campo key={clave} id={clave} etiqueta={etiqueta} error={errors.ficha?.[clave]?.message}>
              <Input id={clave} {...register(`ficha.${clave}`)} />
            </Campo>
          ))}
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-semibold">Campos adicionales</p>
            {adicionales.fields.map((fila, i) => (
              <div key={fila.id} className="flex flex-wrap items-start gap-2">
                <div className="flex-1">
                  <Input aria-label="Nombre del campo" placeholder="Nombre" {...register(`adicionales.${i}.nombre`)} />
                  <p className="text-xs text-red-600">{errors.adicionales?.[i]?.nombre?.message}</p>
                </div>
                <div className="flex-1">
                  <Input aria-label="Valor del campo" placeholder="Valor" {...register(`adicionales.${i}.valor`)} />
                  <p className="text-xs text-red-600">{errors.adicionales?.[i]?.valor?.message}</p>
                </div>
                {!soloLectura && (
                  <Button variant="ghost" size="lg" onClick={() => adicionales.remove(i)}>
                    Quitar
                  </Button>
                )}
              </div>
            ))}
            {!soloLectura && (
              <Button variant="outline" onClick={() => adicionales.append({ nombre: "", valor: "" })}>
                Añadir campo
              </Button>
            )}
          </div>
        </Seccion>

        <Seccion titulo="Estado y visibilidad">
          <Campo id="estado" etiqueta="Estado" error={errors.estado?.message}>
            <select id="estado" className="h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm" {...register("estado")}>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {obtenerEstadoEquipo({ estado, disponible: estado === "disponible" }).etiqueta}
                </option>
              ))}
            </select>
          </Campo>
          <div className="space-y-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" {...register("destacado")} /> Destacado en el inicio
            </label>
            {id === null ? (
              <p className="text-zinc-600">
                El equipo se crea oculto. Publícalo cuando tenga sus fotos.
              </p>
            ) : (
              <label className="flex items-center gap-2">
                <input type="checkbox" {...register("activo")} /> Publicado en la web
              </label>
            )}
          </div>
        </Seccion>
      </fieldset>

      {mensaje && (
        <p
          role={mensaje.error ? "alert" : "status"}
          className={`mt-4 rounded-lg p-3 text-sm ${mensaje.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}
        >
          {mensaje.texto}
        </p>
      )}

      {!soloLectura && (
        <Button type="submit" size="lg" disabled={isSubmitting} className="mt-4">
          {isSubmitting ? "Guardando..." : id === null ? "Crear equipo" : "Guardar cambios"}
        </Button>
      )}
    </form>
  );
}
