import { env } from "cloudflare:workers";
import { and, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { request, sketch } from "@/db/schema";
import { savePhoto, servePhoto } from "@/features/photos/photos.server";
import { signToken, verifyToken } from "@/features/requests/link.server";
import type { Detail } from "@/features/requests/price";
import type { SketchInput } from "@/features/requests/request.schema";

const MODEL = "openai/gpt-image-2.6-sunburst";
// Su política en Cloudflare corta el gasto al llegar al tope mensual en dólares
const GATEWAY = "inkyra";
// Unos USD 0.21 por boceto: 65 al mes caben en ese tope. El diario evita que alguien los agote
const PER_MONTH = 65;
const PER_DAY = 10;
const TIMEOUT_MS = 180_000;
const SCOPE = "boceto:";

const STYLES: Record<Detail, string> = {
  line: "clean linework only, no shading",
  shade: "confident linework with smooth shading",
  fill: "bold linework with solid, high-contrast fill",
};

type Idea = Omit<SketchInput, "cf-turnstile-response">;

// La idea va tal como la escribió la persona: el modelo entiende español
export const describeSketch = ({ idea, cm, detail, color }: Idea) =>
  `A tattoo flash design that a tattoo artist will use to discuss the idea with the client.

The client's idea, in Spanish: "${idea}"

Draw exactly that and do not add elements the client did not mention. If they ask for words, copy the spelling exactly.
Style: ${STYLES[detail]}, ${color ? "in color" : "black ink only"}.
It will be about ${cm} cm on skin, so every line must stay readable at that size.
One centered design with clear margins on plain cream paper. No skin, no body, no mockup, no frame, no caption, no signature.`;

const isSince = (date: Date) => gte(sketch.createdAt, date);

// En UTC, igual que el tope en dólares de Cloudflare
function periods() {
  const now = new Date();
  const [year, month] = [now.getUTCFullYear(), now.getUTCMonth()];
  return {
    now,
    today: new Date(Date.UTC(year, month, now.getUTCDate())),
    thisMonth: new Date(Date.UTC(year, month, 1)),
  };
}

export async function countSketchesLeft() {
  const { today, thisMonth } = periods();
  const [day, month] = await db.batch([
    db
      .select({ used: sql<number>`count(*)` })
      .from(sketch)
      .where(isSince(today)),
    db
      .select({ used: sql<number>`count(*)` })
      .from(sketch)
      .where(isSince(thisMonth)),
  ]);
  return Math.max(0, Math.min(PER_DAY - (day[0]?.used ?? 0), PER_MONTH - (month[0]?.used ?? 0)));
}

// Cuenta y aparta en una sola consulta: varios toques a la vez no pasan del tope
async function reserve() {
  const { now, today, thisMonth } = periods();
  const [reserved] = await db.all<{ id: number }>(sql`
    insert into ${sketch} (created_at)
    select ${sql.param(now, sketch.createdAt)}
    where (select count(*) from ${sketch} where ${isSince(today)}) < ${PER_DAY}
      and (select count(*) from ${sketch} where ${isSince(thisMonth)}) < ${PER_MONTH}
    returning id`);
  if (!reserved) {
    throw new Error("No quedan bocetos");
  }
  return reserved.id;
}

const outputSchema = z.object({ result: z.object({ image: z.url() }) });

async function draw(prompt: string) {
  const output = await env.AI.run(
    MODEL,
    { prompt, quality: "max", size: "1024x1024", background: "opaque", output_format: "webp" },
    { gateway: { id: GATEWAY }, signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const image = await fetch(outputSchema.parse(output).result.image);
  if (!image.ok) {
    throw new Error(`La imagen respondió ${image.status}`);
  }
  return image.blob();
}

// Lo único que cambia entre un pedido y otro es la idea. Por eso 7003, "User Input Error",
// también significa que la rechazaron: Cloudflare no siempre entrega el motivo
const isRefusal = (message: string) =>
  /moderation|safety|flagged|policy_violation|\b7003\b/i.test(message);

// Todo intento cuenta para el tope, salga o no: insistir con una idea rechazada también gasta
export async function createSketch(idea: Idea) {
  const id = await reserve();
  try {
    const photoKey = await savePhoto("sketches", await draw(describeSketch(idea)));
    await db.update(sketch).set({ photoKey }).where(eq(sketch.id, id));
    return await signSketch(id);
  } catch (error) {
    const message = String(error);
    console.error({ message: "boceto fallido", error: message });
    if (isRefusal(message)) {
      return null;
    }
    throw error;
  }
}

export const signSketch = (id: number) => signToken(id, SCOPE);

// Une el boceto a su solicitud. Si la llave no sirve, la solicitud se guarda igual
export async function attachSketch(token: string, requestId: number) {
  const id = await verifyToken(token, SCOPE);
  if (id !== null) {
    await db
      .update(sketch)
      .set({ requestId })
      .where(and(eq(sketch.id, id), isNull(sketch.requestId)));
  }
}

// Para sumarlo a una consulta de solicitudes
export const lastSketchId = sql<
  number | null
>`(select max(id) from sketch where request_id = ${request.id} and photo_key is not null)`;

export async function findSketch(requestId: number) {
  const found = await db.query.sketch.findFirst({
    where: and(eq(sketch.requestId, requestId), isNotNull(sketch.photoKey)),
    orderBy: desc(sketch.id),
  });
  return found ? signSketch(found.id) : null;
}

// Lo abre quien tiene su llave: quien lo pidió o el tatuador
export async function serveSketch(token: string) {
  const id = await verifyToken(token, SCOPE);
  const found = id !== null && (await db.query.sketch.findFirst({ where: eq(sketch.id, id) }));
  return found && found.photoKey
    ? servePhoto(found.photoKey, "private, no-store")
    : new Response(null, { status: 404 });
}
