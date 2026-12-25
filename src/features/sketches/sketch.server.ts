import { env } from "cloudflare:workers";
import { and, asc, eq, gte, isNotNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { request, sketch } from "@/db/schema";
import { savePhoto } from "@/features/photos/photos.server";
import type { Detail } from "@/features/requests/price";

const PER_REQUEST = 2;
// Cloudflare regala 10 000 neuronas al día, hasta las 00:00 UTC. El modelo bueno gasta unas 1364
// por imagen y el ligero unas 104: 5 y 15 suman unas 8400, así que los bocetos no cuestan nada
const PER_DAY = 20;
const BEST_PER_DAY = 5;
const BEST = "@cf/black-forest-labs/flux-2-klein-9b";
const LIGHT = "@cf/black-forest-labs/flux-2-klein-4b";
const SIDE = 1024;
const TIMEOUT_MS = 60_000;

type Row = typeof request.$inferSelect;

const STYLES: Record<Detail, string> = {
  line: "clean bold linework only, no shading",
  shade: "confident linework with smooth whip shading",
  fill: "bold linework with solid high-contrast fill",
};

// La idea va tal como la escribió la persona: el modelo entiende español
export const describeSketch = (idea: string, { detail, color }: Pick<Row, "detail" | "color">) =>
  `Tattoo flash design, ${STYLES[detail ?? "line"]}, ${color ? "limited color palette" : "black ink only"}. One centered design on plain cream paper, nothing else on the page: no skin, no body, no frame, no signature. The design, described in Spanish: ${idea}`;

function startOfDay() {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

const countToday = () => db.$count(sketch, gte(sketch.createdAt, startOfDay()));

export async function listSketches(requestId: number) {
  const rows = await db
    .select({ id: sketch.id })
    .from(sketch)
    .where(and(eq(sketch.requestId, requestId), isNotNull(sketch.photoKey)))
    .orderBy(asc(sketch.id));
  return rows.map(({ id }) => id);
}

// Un cover-up no lleva boceto: depende del tatuaje que hay debajo
export async function countSketchesLeft({ id, status, coverUp }: Row) {
  if (status !== "new" || coverUp) {
    return 0;
  }
  const used = await db.$count(sketch, eq(sketch.requestId, id));
  return Math.max(0, Math.min(PER_REQUEST - used, PER_DAY - (await countToday())));
}

// Cuenta y aparta en una sola consulta: varios toques a la vez no pasan del tope
async function reserve(requestId: number) {
  const [reserved] = await db
    .insert(sketch)
    .select(
      db
        .select({
          id: sql<number>`null`.as("id"),
          requestId: request.id,
          photoKey: sql<null>`null`.as("photo_key"),
          createdAt: sql<Date>`${Math.floor(Date.now() / 1000)}`.as("created_at"),
        })
        .from(request)
        .where(
          and(
            eq(request.id, requestId),
            eq(request.status, "new"),
            eq(request.coverUp, false),
            sql`(select count(*) from sketch where request_id = ${requestId}) < ${PER_REQUEST}`,
            sql`(select count(*) from sketch where created_at >= ${startOfDay().getTime() / 1000}) < ${PER_DAY}`,
          ),
        ),
    )
    .returning({ id: sketch.id });
  if (!reserved) {
    throw new Error("No quedan bocetos");
  }
  return reserved.id;
}

async function draw(model: typeof BEST | typeof LIGHT, prompt: string) {
  const form = new FormData();
  form.set("prompt", prompt);
  form.set("width", String(SIDE));
  form.set("height", String(SIDE));
  // El modelo pide el formulario ya armado, con su separador
  const { body, headers } = new Response(form);
  const { image } = await env.AI.run(
    model,
    { multipart: { body: body ?? undefined, contentType: headers.get("content-type") ?? "" } },
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  if (!image) {
    throw new Error("El modelo no devolvió una imagen");
  }
  return new Blob([Uint8Array.fromBase64(image)]);
}

async function drawBest(prompt: string) {
  try {
    return await draw(BEST, prompt);
  } catch (error) {
    console.error({ message: "boceto: falló el modelo bueno", error: String(error) });
    return draw(LIGHT, prompt);
  }
}

export async function createSketch({ id: requestId, detail, color }: Row, idea: string) {
  const id = await reserve(requestId);
  try {
    const prompt = describeSketch(idea, { detail, color });
    const image =
      (await countToday()) <= BEST_PER_DAY ? await drawBest(prompt) : await draw(LIGHT, prompt);
    await db
      .update(sketch)
      .set({ photoKey: await savePhoto("sketches", image) })
      .where(eq(sketch.id, id));
  } catch (error) {
    console.error({ message: "boceto fallido", error: String(error) });
    // No se le cobra a la persona un intento que no funcionó
    await db.delete(sketch).where(eq(sketch.id, id));
    throw error;
  }
}
