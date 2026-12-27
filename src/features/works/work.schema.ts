import * as z from "zod/mini";

import { photoSchema } from "@/features/photos/photo.schema";
import { DETAILS, MAX_CM, MIN_CM, ZONES } from "@/features/requests/price";
import { whole } from "@/lib/schema";

export const workSchema = z.object({
  photo: photoSchema,
  zone: z.enum(ZONES),
  detail: z.enum(DETAILS),
  cm: whole(MIN_CM, MAX_CM),
  price: whole(1, 20_000),
});

export type WorkInput = z.output<typeof workSchema>;

// Lo que hay en el formulario antes de elegir la foto
export type WorkDraft = Omit<WorkInput, "photo"> & { photo: File | undefined };
