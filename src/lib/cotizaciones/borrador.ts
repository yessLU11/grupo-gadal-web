// Memoria del formulario mientras la pestaña sigue abierta. Sobrevive si el
// formulario se desmonta (p. ej. al vaciar el carrito) y se borra al enviar bien.
// No se guarda en el navegador: contiene datos personales.
import type { DatosFormularioCotizacion } from "@/lib/validaciones/cotizacion";

export type Origen = "carrito" | "contacto";

interface Borrador {
  id?: string;
  datos?: DatosFormularioCotizacion;
}

const borradores: Record<Origen, Borrador> = { carrito: {}, contacto: {} };

export const leerBorrador = (origen: Origen) => borradores[origen].datos;

export function guardarBorrador(origen: Origen, datos: DatosFormularioCotizacion) {
  borradores[origen].datos = datos;
}

// El mismo id en cada reintento, para no duplicar la cotización
export function idDeSolicitud(origen: Origen) {
  return (borradores[origen].id ??= crypto.randomUUID());
}

// Solo después de un envío exitoso
export function descartarBorrador(origen: Origen) {
  borradores[origen] = {};
}
