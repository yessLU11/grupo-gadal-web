// Validación compartida entre el formulario y la Server Action.
// Los límites coinciden con los CHECK de la migración de cotizaciones.
import { z } from "zod";

// PENDIENTE DE APROBACIÓN LEGAL: texto y versión provisionales.
// Al cambiar el texto, cambiar también la versión.
export const TEXTO_PRIVACIDAD =
  "Autorizo a GRUPO GADAL S.A.C. a tratar mis datos personales para atender esta solicitud de cotización y comunicarse conmigo.";
export const AVISO_YA_REGISTRADA =
  "Tu solicitud ya estaba registrada. Si cambiaste algún dato, avísanos por WhatsApp";

export const VERSION_PRIVACIDAD = "borrador-2026-12";

export const MAXIMO_EQUIPOS = 30;
export const MAXIMO_CANTIDAD = 99;

const opcional = (max: number) =>
  z.string().trim().max(max, `Máximo ${max} caracteres`).optional();

const DOCUMENTOS = {
  RUC: { digitos: 11, mensaje: "El RUC debe tener 11 dígitos" },
  DNI: { digitos: 8, mensaje: "El DNI debe tener 8 dígitos" },
} as const;

export const esquemaCotizacion = z
  .object({
    tipoDocumento: z.enum(["RUC", "DNI"]),
    numeroDocumento: z.string().trim().max(11, "Máximo 11 dígitos"),
    nombresApellidos: z
      .string()
      .trim()
      .min(3, "Ingrese sus nombres y apellidos completos")
      .max(120, "Máximo 120 caracteres"),
    razonSocial: opcional(150),
    pais: z.string().min(1, "Seleccione el país").max(60),
    departamento: z.string().min(1, "Seleccione el departamento del proyecto").max(60),
    correo: z
      .string()
      .trim()
      .max(254, "Máximo 254 caracteres")
      .email("Ingrese un correo electrónico corporativo válido"),
    codigoPais: z.string().regex(/^\+[0-9]{1,4}$/, "Seleccione código de país"),
    celular: z
      .string()
      .trim()
      .min(9, "Ingrese al menos 9 dígitos de celular")
      .max(15, "Máximo 15 dígitos")
      .regex(/^[0-9]+$/, "Solo se permiten dígitos numéricos"),
    tipoOperacion: z.literal("Alquiler"),
    tipoMaquinaria: opcional(300),
    equipoAdicional: opcional(300),
    mensaje: opcional(2000),
    aceptaPrivacidad: z.boolean().refine((v) => v, "Debe aceptar para enviar la solicitud"),
  })
  .superRefine((datos, contexto) => {
    const { digitos, mensaje } = DOCUMENTOS[datos.tipoDocumento];
    if (!new RegExp(`^[0-9]{${digitos}}$`).test(datos.numeroDocumento)) {
      contexto.addIssue({ code: z.ZodIssueCode.custom, path: ["numeroDocumento"], message: mensaje });
    }
    if (datos.tipoDocumento === "RUC" && (datos.razonSocial?.length ?? 0) < 3) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["razonSocial"],
        message: "La razón social es obligatoria al seleccionar RUC",
      });
    }
  });

export type DatosFormularioCotizacion = z.infer<typeof esquemaCotizacion>;

// Lo que recibe la Server Action. De cada equipo, solo id y cantidad.
export const esquemaSolicitud = z.object({
  id: z.string().uuid(),
  origen: z.enum(["carrito", "contacto"]),
  datos: esquemaCotizacion,
  equipos: z
    .array(
      z.object({
        id: z.string().uuid(),
        cantidad: z.number().int().min(1).max(MAXIMO_CANTIDAD),
      })
    )
    .max(MAXIMO_EQUIPOS),
  // Campo trampa: una persona no lo ve y debe llegar vacío
  trampa: z.string().max(200),
});

export type Solicitud = z.input<typeof esquemaSolicitud>;
