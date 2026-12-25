import { z } from "zod";

// Las dos opciones y los dos tipos de bien del formato oficial (Anexo I, D.S. 101-2022-PCM)
export const KINDS = ["claim", "grievance"] as const;
export const ITEMS = ["service", "product"] as const;

const required = (message: string, max: number) =>
  z.string().trim().min(3, message).max(max, `Resúmelo un poco: máximo ${max} letras.`);

export const complaintSchema = z.object({
  kind: z.enum(KINDS, "Elige si es un reclamo o una queja."),
  name: required("Escribe tu nombre completo.", 120),
  document: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{8,12}$/, "Escribe tu DNI o carné de extranjería."),
  address: required("Escribe tu dirección.", 200),
  phone: z
    .string()
    .transform((value) => value.replaceAll(/\D/g, ""))
    .pipe(z.string().regex(/^\d{7,11}$/, "Escribe un teléfono válido.")),
  email: z.email("Escribe un correo válido: ahí te respondemos.").max(120),
  // Solo si quien reclama es menor de edad
  guardian: z.string().trim().max(120).default(""),
  item: z.enum(ITEMS).default("service"),
  // En soles. Vacío si no reclama dinero
  amount: z
    .string()
    .trim()
    .default("")
    .transform((value) => (value === "" ? null : Number(value.replace(",", "."))))
    .pipe(z.number("Escribe solo el número.").min(0).max(100_000).nullable()),
  description: required("Cuéntanos qué contrataste.", 300),
  detail: required("Cuéntanos qué pasó.", 2000),
  demand: required("Escribe qué quieres que hagamos.", 1000),
  // Reemplaza a la firma en un libro virtual (art. 5)
  confirmed: z.literal("true", "Falta confirmar que estás de acuerdo con lo que escribiste."),
  "cf-turnstile-response": z.string().default(""),
});

export type ComplaintInput = z.infer<typeof complaintSchema>;

export const answerSchema = z.object({
  id: z.number().int().positive(),
  response: required("Escribe tu respuesta.", 2000),
});
