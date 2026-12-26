import { z } from "zod";

import { photoSchema } from "@/features/photos/photo.schema";

import { DEFAULT_QUOTE, DETAILS, MIN_CM, OVER_MAX_CM, ZONES } from "./price";

// Lo que la portada pasa al formulario por la dirección
export const quoteSearchSchema = z.object({
  cm: z.number().int().min(MIN_CM).max(OVER_MAX_CM).optional().catch(undefined),
  detail: z.enum(DETAILS).optional().catch(undefined),
  color: z.boolean().optional().catch(undefined),
  // El trabajo de la portada que le gustó
  trabajo: z.number().int().positive().optional().catch(undefined),
});

// Mismos esquemas en el celular, para avisar al instante, y en el servidor, que es el que manda

// Lo único que sale hacia la IA
export const sketchSchema = z.object({
  idea: z
    .string()
    .trim()
    .min(3, "Cuéntanos qué te quieres tatuar.")
    .max(600, "Resúmelo un poco: máximo 600 letras."),
  cm: z.coerce.number().int().min(MIN_CM).max(OVER_MAX_CM).default(DEFAULT_QUOTE.cm),
  detail: z.enum(DETAILS).default(DEFAULT_QUOTE.detail),
  color: z.stringbool().default(DEFAULT_QUOTE.color),
  "cf-turnstile-response": z.string().default(""),
});

export type SketchInput = z.infer<typeof sketchSchema>;

export const requestSchema = sketchSchema
  .extend({
    zone: z.enum(ZONES, "Elige en qué parte."),
    coverUp: z.stringbool().default(false),
    name: z.string().trim().min(2, "Escribe tu nombre.").max(60, "Escribe un nombre más corto."),
    whatsapp: z
      .string()
      .transform((value) => value.replaceAll(/\D/g, "").replace(/^51(?=\d{9}$)/, ""))
      .pipe(z.string().regex(/^9\d{8}$/, "Son 9 números y empieza con 9.")),
    consent: z.literal("true", "Falta tu permiso para guardar tus datos."),
    photo: photoSchema.optional(),
    workId: z.coerce.number().int().positive().optional(),
    // El boceto que eligió mandar. Vacío si no quiso ninguno
    sketch: z.string().default(""),
  })
  .refine(({ coverUp, photo }) => !coverUp || photo, {
    path: ["photo"],
    message: "Falta la foto del tatuaje que quieres tapar.",
  });

export type RequestInput = z.infer<typeof requestSchema>;
