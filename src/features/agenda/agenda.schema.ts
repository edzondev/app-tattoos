import * as z from "zod/mini";

import { requiredText } from "@/lib/schema";

export const daySchema = z.iso.date();

export const noteSchema = z.object({
  startsAt: z.date(),
  label: requiredText(80, "Escribe quién viene o qué harás."),
});
