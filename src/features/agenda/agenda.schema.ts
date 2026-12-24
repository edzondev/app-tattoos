import { z } from "zod";

export const daySchema = z.iso.date();

export const noteSchema = z.object({
  startsAt: z.date(),
  label: z.string().trim().min(2, "Escribe quién viene o qué harás.").max(80),
});
