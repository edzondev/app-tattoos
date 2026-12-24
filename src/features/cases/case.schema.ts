import { z } from "zod";

export const caseIdSchema = z.number().int().positive();

const soles = z
  .number("Escribe un número.")
  .int("Sin céntimos.")
  .min(1, "Escribe un número.")
  .max(20_000);

export const quoteSchema = z
  .object({
    id: caseIdSchema,
    price: soles,
    deposit: soles,
    dates: z.array(z.date()).min(1, "Propón al menos una fecha.").max(3),
  })
  .refine(({ price, deposit }) => deposit <= price, {
    path: ["deposit"],
    message: "El adelanto no puede ser mayor que el precio.",
  })
  .refine(({ dates }) => new Set(dates.map((date) => date.getTime())).size === dates.length, {
    path: ["dates"],
    message: "Repetiste una fecha. Cambia una.",
  });

export const CASE_ACTIONS = ["remind", "arrived", "missing", "finish", "close"] as const;

export const caseActionSchema = z.object({ id: caseIdSchema, action: z.enum(CASE_ACTIONS) });

export type CaseAction = (typeof CASE_ACTIONS)[number];

export const moveSchema = z.object({ id: caseIdSchema, date: z.date() });
