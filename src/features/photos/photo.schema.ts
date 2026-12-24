import { z } from "zod";

// El celular la reduce antes de enviarla y el servidor lo vuelve a exigir
export const MAX_PHOTO_SIDE = 1600;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const photoSchema = z.instanceof(File).refine((file) => file.size <= MAX_PHOTO_BYTES);
