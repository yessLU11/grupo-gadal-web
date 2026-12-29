// src/app/(publico)/page.tsx
import { obtenerMaquinarias } from "@/lib/consultas/maquinarias";
import { HeroInicio } from "@/secciones/hero-inicio";
import { ServiciosInicio } from "@/secciones/servicios-inicio";
import { RetoOperativo } from "@/secciones/reto-operativo";
import { BeneficiosOperativos } from "@/secciones/beneficios-operativos";
import { FlotaDestacada } from "@/secciones/flota-destacada";
import { TestimoniosSeccion } from "@/secciones/testimonios-seccion";
import { PreguntasFrecuentes } from "@/secciones/preguntas-frecuentes";
import { LlamadoAccion } from "@/secciones/llamado-accion";

// Respaldo: la página se refresca como máximo cada hora
export const revalidate = 3600;

export default async function PaginaInicio() {
  const equipos = await obtenerMaquinarias();

  return (
    <>
      <HeroInicio />
      <ServiciosInicio />
      <RetoOperativo />
      <BeneficiosOperativos />
      <FlotaDestacada equipos={equipos} />
      <TestimoniosSeccion />
      <PreguntasFrecuentes />
      <LlamadoAccion />
    </>
  );
}
