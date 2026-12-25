import { env } from "cloudflare:workers";

import { MAX_PHOTO_SIDE } from "./photo.schema";

// Volver a codificar la foto descarta archivos disfrazados y borra los datos ocultos, como el GPS
export async function savePhoto(folder: "requests" | "sketches" | "works", photo: Blob) {
  const image = await env.IMAGES.input(photo.stream())
    .transform({ width: MAX_PHOTO_SIDE, height: MAX_PHOTO_SIDE, fit: "scale-down" })
    .output({ format: "image/webp", quality: 80 });
  const key = `${folder}/${crypto.randomUUID()}.webp`;
  await env.PRIVATE_BUCKET.put(key, await image.response().arrayBuffer());
  return key;
}

export async function servePhoto(key: string, cacheControl: string) {
  const photo = await env.PRIVATE_BUCKET.get(key);
  return photo
    ? new Response(photo.body, {
        headers: { "Content-Type": "image/webp", "Cache-Control": cacheControl },
      })
    : new Response(null, { status: 404 });
}

export async function deletePhotos(keys: Array<string>) {
  if (keys.length > 0) {
    await env.PRIVATE_BUCKET.delete(keys);
  }
}
