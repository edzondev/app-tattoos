import * as z from "zod/mini";

// El celular la reduce antes de enviarla y el servidor lo vuelve a exigir
export const MAX_PHOTO_SIDE = 1600;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const photoSchema = z.file("Falta la foto.").check(z.maxSize(MAX_PHOTO_BYTES));
