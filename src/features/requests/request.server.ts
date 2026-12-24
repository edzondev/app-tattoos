import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { request } from "@/db/schema";

import { signToken, verifyToken } from "./link.server";
import { estimatePrice } from "./price";
import { MAX_PHOTO_SIDE } from "./request.schema";
import type { RequestInput } from "./request.schema";

// Volver a codificar la foto descarta archivos disfrazados y borra los datos ocultos, como el GPS
async function savePhoto(photo: File) {
  const image = await env.IMAGES.input(photo.stream())
    .transform({ width: MAX_PHOTO_SIDE, height: MAX_PHOTO_SIDE, fit: "scale-down" })
    .output({ format: "image/webp", quality: 80 });
  const key = `requests/${crypto.randomUUID()}.webp`;
  await env.PRIVATE_BUCKET.put(key, await image.response().arrayBuffer(), {
    httpMetadata: { contentType: "image/webp" },
  });
  return key;
}

export async function createRequest(input: RequestInput) {
  const { name, whatsapp, idea, zone, coverUp, cm, detail, color, photo } = input;
  const range = estimatePrice({ cm, detail, color });
  const quote = { cm, detail, color, priceMin: range?.min, priceMax: range?.max };

  const { id } = await db
    .insert(request)
    .values({
      name,
      whatsapp,
      idea,
      zone,
      coverUp,
      photoKey: photo && (await savePhoto(photo)),
      ...(coverUp ? null : quote),
    })
    .returning({ id: request.id })
    .get();
  return signToken(id);
}

// Solo lo que el cliente ve en su enlace. El WhatsApp no sale de la base
export async function findRequest(token: string) {
  const id = await verifyToken(token);
  if (id === null) {
    return null;
  }
  const row = await db.query.request.findFirst({
    where: eq(request.id, id),
    columns: { whatsapp: false, photoKey: false, createdAt: false },
  });
  return row ?? null;
}
