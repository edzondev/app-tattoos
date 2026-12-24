import { z } from "zod";

import { photoSchema } from "@/features/photos/photo.schema";
import { DETAILS, MAX_CM, MIN_CM, ZONES } from "@/features/requests/price";

export const workSchema = z.object({
  photo: photoSchema,
  zone: z.enum(ZONES, "Elige la zona."),
  detail: z.enum(DETAILS, "Elige el detalle."),
  cm: z.coerce
    .number("Escribe los cm.")
    .int()
    .min(MIN_CM, `Entre ${MIN_CM} y ${MAX_CM} cm.`)
    .max(MAX_CM, `Entre ${MIN_CM} y ${MAX_CM} cm.`),
  price: z.coerce
    .number("Escribe cuánto cobraste.")
    .int()
    .min(1, "Escribe cuánto cobraste.")
    .max(20_000),
});
