import * as z from "zod/mini";

import { photoSchema } from "@/features/photos/photo.schema";
import { accepted, cellphone, humanToken, idSchema, requiredText, whole } from "@/lib/schema";

import { DETAILS, MIN_CM, OVER_MAX_CM, ZONES } from "./price";

const cm = whole(MIN_CM, OVER_MAX_CM);
const detail = z.enum(DETAILS);
const color = z.boolean();

// Lo que la portada pasa al formulario por la dirección. Un valor raro se ignora
const orNothing = <T extends z.ZodMiniType>(schema: T) => z.catch(z.optional(schema), undefined);

export const quoteSearchSchema = z.object({
  cm: orNothing(cm),
  detail: orNothing(detail),
  color: orNothing(color),
  // El trabajo de la portada que le gustó
  trabajo: orNothing(idSchema),
});

// Mismos esquemas en el celular, para avisar al instante, y en el servidor, que es el que manda

// Lo único que sale hacia la IA
export const sketchSchema = z.object({
  idea: requiredText(600, "Cuéntanos qué te quieres tatuar."),
  quote: z.object({ cm, detail, color }),
  turnstile: humanToken,
});

export type SketchInput = z.output<typeof sketchSchema>;

export const requestSchema = z
  .extend(sketchSchema, {
    zone: z.enum(ZONES, "Elige en qué parte."),
    coverUp: z.boolean(),
    name: requiredText(60, "Escribe tu nombre."),
    whatsapp: z.string().check(cellphone, z.regex(/^9\d{8}$/, "Son 9 números y empieza con 9.")),
    consent: accepted("Falta tu permiso para guardar tus datos."),
    photo: z.optional(photoSchema),
    workId: z.optional(idSchema),
    // El boceto que eligió mandar. Vacío si no quiso ninguno
    sketch: z.string(),
  })
  .check(
    z.refine(({ coverUp, photo }) => !coverUp || photo !== undefined, {
      path: ["photo"],
      error: "Falta la foto del tatuaje que quieres tapar.",
    }),
  );

export type RequestInput = z.output<typeof requestSchema>;

// Lo que hay en el formulario mientras se llena
export type RequestDraft = Omit<RequestInput, "zone"> & { zone: RequestInput["zone"] | "" };
