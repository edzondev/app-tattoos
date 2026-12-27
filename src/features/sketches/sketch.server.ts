import { and, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { request, sketch } from "@/db/schema";
import { savePhoto, servePhoto } from "@/features/photos/photos.server";
import { signToken, verifyToken } from "@/features/requests/link.server";

import { draw, isRefusal } from "./sketch.ai.server";
import type { Idea } from "./sketch.ai.server";
import { PER_DAY, PER_MONTH } from "./sketch.config";

const SCOPE = "boceto:";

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

const countSince = (date: Date) =>
  sql<number>`(select count(*) from ${sketch} where ${isSince(date)})`;

export async function countSketchesLeft() {
  const { today, thisMonth } = periods();
  const { day, month } = await db.get<{ day: number; month: number }>(
    sql`select ${countSince(today)} as day, ${countSince(thisMonth)} as month`,
  );
  return Math.max(0, Math.min(PER_DAY - day, PER_MONTH - month));
}

// Cuenta y aparta en una sola consulta: varios toques a la vez no pasan del tope
async function reserve() {
  const { now, today, thisMonth } = periods();
  const [reserved] = await db.all<{ id: number }>(sql`
    insert into ${sketch} (created_at)
    select ${sql.param(now, sketch.createdAt)}
    where ${countSince(today)} < ${PER_DAY} and ${countSince(thisMonth)} < ${PER_MONTH}
    returning id`);
  if (!reserved) {
    throw new Error("No quedan bocetos");
  }
  return reserved.id;
}

// Todo intento cuenta para el tope, salga o no: insistir con una idea rechazada también gasta
export async function createSketch(idea: Idea) {
  const id = await reserve();
  try {
    const photoKey = await savePhoto("sketches", await draw(idea));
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
