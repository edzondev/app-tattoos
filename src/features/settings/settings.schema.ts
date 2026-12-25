import { z } from "zod";

import { DEFAULT_PRICING } from "../requests/price";

const whole = (min: number, max: number) =>
  z
    .number("Falta un número.")
    .int("Usa números enteros.")
    .min(min, `El mínimo es ${min}.`)
    .max(max, `El máximo es ${max}.`);
const soles = whole(0, 20_000);
const range = z
  .object({ min: soles, max: soles })
  .refine(({ min, max }) => min <= max, "En cada precio, el primero va más bajo que el segundo.");
const ranges = z.tuple([range, range, range]);
const text = z.string().trim().max(120);
const phone = z
  .string()
  .transform((value) => value.replaceAll(/\D/g, "").replace(/^51(?=\d{9}$)/, ""))
  .pipe(z.string().regex(/^(9\d{8})?$/, "Los celulares tienen 9 números y empiezan con 9."));

export const settingsSchema = z.object({
  pricing: z
    .object({
      table: z.object({ line: ranges, shade: ranges, fill: ranges }),
      colorPercent: whole(0, 200),
    })
    .default(DEFAULT_PRICING),
  depositPercent: whole(1, 100).default(30),
  depositMin: soles.default(50),
  validDays: whole(1, 60).default(7),
  // Sin horario ni Yape no se puede cotizar. Los pone el tatuador, no se inventan aquí
  weekdays: z.array(whole(0, 6)).default([]),
  hours: z
    .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
    .transform((hours) => [...new Set(hours)].toSorted())
    .default([]),
  payHolder: text.default(""),
  payNumber: phone.default(""),
  artistName: text.default(""),
  whatsapp: phone.default(""),
  // Qué pasa con el adelanto si el cliente cancela. Lo decide el tatuador
  cancelPolicy: z.string().trim().max(300, "Resúmelo: máximo 300 letras.").default(""),
  // El enlace "Pedir reseñas" de su ficha de Google
  reviewUrl: z
    .union([
      z.literal(""),
      z.url({ protocol: /^https$/, error: "El enlace de reseñas empieza con https://" }),
    ])
    .default(""),
  // Solo la ve quien ya tiene su cita confirmada
  address: text.default(""),
  // Datos legales. Son públicos: van en la privacidad y en el Libro de Reclamaciones
  legalName: text.default(""),
  ruc: z
    .string()
    .trim()
    .regex(/^((10|15|17|20)\d{9})?$/, "El RUC tiene 11 números.")
    .default(""),
  legalAddress: text.default(""),
  email: z.union([z.literal(""), z.email("Escribe un correo válido.")]).default(""),
});

export type Settings = z.infer<typeof settingsSchema>;

export type Provider = Pick<Settings, "legalName" | "ruc" | "legalAddress" | "email">;

// Sin estos datos el Libro de Reclamaciones y la privacidad están incompletos
export const hasLegalData = ({ legalName, ruc, legalAddress, email }: Provider) =>
  [legalName, ruc, legalAddress, email].every((value) => value !== "");

export const canQuote = ({ weekdays, hours, payHolder, payNumber }: Settings) =>
  weekdays.length > 0 && hours.length > 0 && payHolder !== "" && payNumber !== "";
