// src/app/(publico)/equipos/[slug]/page.tsx
import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  obtenerMaquinariaPorSlug,
  obtenerMaquinarias,
} from "@/lib/consultas/maquinarias";
import { FichaTecnica } from "@/secciones/ficha-tecnica";

interface Props {
  params: Promise<{ slug: string }>;
}

export const revalidate = 3600;

export async function generateStaticParams() {
  const equipos = await obtenerMaquinarias();
  return equipos.map((m) => ({
    slug: m.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const equipo = await obtenerMaquinariaPorSlug(slug);

  if (!equipo) {
    return {
      title: "Equipo no encontrado | GRUPO GADAL",
    };
  }

  return {
    title: `${equipo.nombre} | Alquiler de Maquinaria Pesada | GRUPO GADAL`,
    description: equipo.descripcionCorta,
  };
}

export default async function PaginaDetalleEquipo({ params }: Props) {
  const { slug } = await params;
  const equipo = await obtenerMaquinariaPorSlug(slug);

  if (!equipo) {
    notFound();
  }

  // Equipos relacionados del mismo sector o categoría
  const relacionados = (await obtenerMaquinarias())
    .filter(
      (m) =>
        m.id !== equipo.id &&
        (m.sector === equipo.sector || m.categoria === equipo.categoria)
    )
    .slice(0, 3);

  return <FichaTecnica maquinaria={equipo} equiposRelacionados={relacionados} />;
}
