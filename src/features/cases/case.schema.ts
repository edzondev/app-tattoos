import * as z from "zod/mini";

import { idSchema, whole } from "@/lib/schema";

const soles = whole(1, 20_000);

export const quoteSchema = z
  .object({
    id: idSchema,
    price: soles,
    deposit: soles,
    dates: z.array(z.date()).check(z.minLength(1, "Propón al menos una fecha."), z.maxLength(3)),
  })
  .check(
    z.refine(({ price, deposit }) => deposit <= price, {
      path: ["deposit"],
      error: "El adelanto no puede ser mayor que el precio.",
    }),
    z.refine(({ dates }) => new Set(dates.map(Number)).size === dates.length, {
      path: ["dates"],
      error: "Repetiste una fecha. Cambia una.",
    }),
  );

const CASE_ACTIONS = ["remind", "arrived", "missing", "finish", "close"] as const;

export const caseActionSchema = z.object({ id: idSchema, action: z.enum(CASE_ACTIONS) });

export type CaseAction = (typeof CASE_ACTIONS)[number];

export const moveSchema = z.object({ id: idSchema, date: z.date() });
