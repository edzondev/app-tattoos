import * as z from "zod/mini";

import {
  accepted,
  humanToken,
  idSchema,
  onlyDigits,
  optionalText,
  requiredText,
} from "@/lib/schema";

// Las dos opciones y los dos tipos de bien del formato oficial (Anexo I, D.S. 101-2022-PCM)
export const KINDS = ["claim", "grievance"] as const;
export const ITEMS = ["service", "product"] as const;

export const complaintSchema = z.object({
  kind: z.enum(KINDS, "Elige si es un reclamo o una queja."),
  name: requiredText(120, "Escribe tu nombre completo."),
  document: z
    .string()
    .check(
      z.trim(),
      z.toUpperCase(),
      z.regex(/^[A-Z0-9]{8,12}$/, "Escribe tu DNI o carné de extranjería."),
    ),
  address: requiredText(200, "Escribe tu dirección."),
  phone: z
    .string()
    .check(z.overwrite(onlyDigits), z.regex(/^\d{7,11}$/, "Escribe un teléfono válido.")),
  email: z.email("Escribe un correo válido: ahí te respondemos.").check(z.maxLength(120)),
  // Solo si quien reclama es menor de edad
  guardian: optionalText(),
  item: z.enum(ITEMS),
  // En soles. Vacío si no reclama dinero
  amount: z.pipe(
    z.pipe(
      optionalText(),
      z.transform((value: string) => (value === "" ? null : Number(value.replace(",", ".")))),
    ),
    z.nullable(z.number("Escribe solo el número.").check(z.gte(0), z.lte(100_000))),
  ),
  description: requiredText(300, "Cuéntanos qué contrataste."),
  detail: requiredText(2000, "Cuéntanos qué pasó."),
  demand: requiredText(1000, "Escribe qué quieres que hagamos."),
  // Reemplaza a la firma en un libro virtual (art. 5)
  confirmed: accepted("Falta confirmar que estás de acuerdo con lo que escribiste."),
  turnstile: humanToken,
});

export type ComplaintInput = z.output<typeof complaintSchema>;

// Lo que hay en el formulario mientras se llena
export type ComplaintDraft = Omit<z.input<typeof complaintSchema>, "kind"> & {
  kind: ComplaintInput["kind"] | "";
};

export const answerSchema = z.object({
  id: idSchema,
  response: requiredText(2000, "Escribe tu respuesta."),
});
