import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { buttonVariants } from "@/components/ui/button";
import { exigirRol } from "@/lib/auth/exigir-rol";
import { formatearFecha, leerItems } from "@/lib/cotizaciones/panel";
import { createClient } from "@/lib/supabase/server";
import { GestionCotizacion } from "./gestion-cotizacion";

function Datos({ filas }: { filas: [string, string | null][] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {filas
        .filter(([, valor]) => valor)
        .map(([etiqueta, valor]) => (
          <div key={etiqueta} className="min-w-0">
            <dt className="text-xs font-bold uppercase text-zinc-500">{etiqueta}</dt>
            <dd className="break-words text-sm font-semibold">{valor}</dd>
          </div>
        ))}
    </dl>
  );
}

const CLASE_TARJETA = "rounded-xl border border-zinc-200 bg-white p-5 space-y-4";

export default async function PaginaCotizacion({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirRol(["admin", "comercial"]);

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: c, error } = await supabase
    .from("cotizaciones")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`No se pudo leer la cotización: ${error.code}`);
  if (!c) notFound();

  const items = leerItems(c.items_json);
  // Las filas anteriores a esta versión no tienen prefijo de país
  const numero = `${c.codigo_pais ?? "+51"}${c.cliente_telefono}`.replace(/\D/g, "");
  const saludo = `Hola ${c.cliente_nombre}, le escribimos de GRUPO GADAL por su solicitud ${c.codigo_cotizacion}.`;

  return (
    <div className="max-w-3xl space-y-4">
      <Link href="/admin/cotizaciones" className="text-sm font-bold hover:underline">
        ← Cotizaciones
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-2xl font-black">{c.codigo_cotizacion}</h1>
          <p className="text-sm text-zinc-600">
            {formatearFecha(c.created_at)}
            {c.origen && ` · Formulario de ${c.origen}`}
          </p>
        </div>
        <a
          href={`https://wa.me/${numero}?text=${encodeURIComponent(saludo)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ size: "lg" })}
        >
          Responder por WhatsApp
        </a>
      </div>

      <section className={CLASE_TARJETA}>
        <h2 className="font-black">Seguimiento</h2>
        <GestionCotizacion key={c.id} id={c.id} estado={c.estado} total={c.total_estimado} />
      </section>

      <section className={CLASE_TARJETA}>
        <h2 className="font-black">Cliente</h2>
        <Datos
          filas={[
            ["Contacto", c.cliente_nombre],
            ["Empresa", c.empresa_nombre],
            [c.tipo_documento ?? "Documento", c.numero_documento],
            ["Correo", c.cliente_email],
            ["Celular", `${c.codigo_pais ?? ""} ${c.cliente_telefono}`.trim()],
            ["Proyecto", [c.departamento, c.pais].filter(Boolean).join(", ")],
            [
              "Aceptó tratamiento de datos",
              c.acepta_privacidad_at
                ? `${formatearFecha(c.acepta_privacidad_at)} (${c.version_privacidad})`
                : null,
            ],
          ]}
        />
      </section>

      <section className={CLASE_TARJETA}>
        <h2 className="font-black">Equipos</h2>
        {items.length === 0 ? (
          <p className="text-sm text-zinc-600">No se eligieron equipos del catálogo.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {items.map((item, i) => (
              <li key={i}>
                <span className="font-bold">{item.cantidad} × </span>
                {item.id ? (
                  <Link href={`/admin/equipos/${item.id}`} className="font-bold hover:underline">
                    {item.nombre}
                  </Link>
                ) : (
                  <span className="font-bold">{item.nombre}</span>
                )}
                <span className="text-zinc-600">
                  {[item.modelo, item.codigo].filter(Boolean).map((t) => ` · ${t}`)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Datos
          filas={[
            ["Maquinarias de interés", c.tipo_maquinaria],
            ["Maquinaria adicional", c.equipo_adicional],
          ]}
        />
      </section>

      {c.mensaje && (
        <section className={CLASE_TARJETA}>
          <h2 className="font-black">Mensaje</h2>
          <p className="whitespace-pre-wrap break-words text-sm">{c.mensaje}</p>
        </section>
      )}
    </div>
  );
}
