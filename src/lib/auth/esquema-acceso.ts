import { z } from "zod";

export const esquemaAcceso = z.object({
  correo: z
    .string()
    .trim()
    .min(1, "Escribe tu correo")
    .email("Escribe un correo válido"),
  contrasena: z.string().min(1, "Escribe tu contraseña"),
});

export type DatosAcceso = z.infer<typeof esquemaAcceso>;
