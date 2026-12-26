import { and, eq, inArray, isNotNull, isNull, lt, or } from "drizzle-orm";

import { db } from "@/db";
import { complaint, request, sketch } from "@/db/schema";
import { readInbox } from "@/features/cases/case.server";
import { deletePhotos } from "@/features/photos/photos.server";
import { notify } from "@/features/push/notify.server";
import { firstName } from "@/features/requests/labels";
import { formatTime, toDay } from "@/lib/lima";

const DAY_MS = 86_400_000;
const KEEP_DAYS = 90;
// Los que nadie envió. Más de un mes: hasta entonces cuentan para el tope mensual
const UNSENT_SKETCH_DAYS = 32;
// También es lo que la ley pide conservar el Libro de Reclamaciones
const RECORD_YEARS = 2;
// D1 acepta 100 valores por consulta. Lo que sobre sale al día siguiente
const BATCH = 90;

const idsOf = (rows: Array<{ id: number }>) => rows.map(({ id }) => id);
const keysOf = (rows: Array<{ photoKey: string | null }>) =>
  rows.flatMap(({ photoKey }) => photoKey ?? []);

// Lo prometido en la política de privacidad: fotos y bocetos borrados a los 90 días del cierre
export async function deleteOldPhotos() {
  const limit = new Date(Date.now() - KEEP_DAYS * DAY_MS);
  const unsentLimit = new Date(Date.now() - UNSENT_SKETCH_DAYS * DAY_MS);
  const isOver = or(
    and(inArray(request.status, ["done", "closed"]), lt(request.statusAt, limit)),
    and(eq(request.status, "quoted"), lt(request.expiresAt, limit)),
  );
  const photos = await db
    .select({ id: request.id, photoKey: request.photoKey })
    .from(request)
    .where(and(isNotNull(request.photoKey), isOver))
    .limit(BATCH);
  const sketches = await db
    .select({ id: sketch.id, photoKey: sketch.photoKey })
    .from(sketch)
    .leftJoin(request, eq(sketch.requestId, request.id))
    .where(or(isOver, and(isNull(sketch.requestId), lt(sketch.createdAt, unsentLimit))))
    .limit(BATCH);

  await deletePhotos(keysOf([...photos, ...sketches]));
  await db.batch([
    db
      .update(request)
      .set({ photoKey: null })
      .where(inArray(request.id, idsOf(photos))),
    db.delete(sketch).where(inArray(sketch.id, idsOf(sketches))),
  ]);
}

// A los 2 años sin movimiento se borra todo lo demás de la persona
export async function deleteOldRecords() {
  const limit = new Date();
  limit.setUTCFullYear(limit.getUTCFullYear() - RECORD_YEARS);

  const old = await db
    .select({ id: request.id, photoKey: request.photoKey })
    .from(request)
    .where(and(lt(request.createdAt, limit), lt(request.statusAt, limit)))
    .limit(BATCH);
  const sketches = await db
    .select({ photoKey: sketch.photoKey })
    .from(sketch)
    .where(inArray(sketch.requestId, idsOf(old)));

  await deletePhotos(keysOf([...old, ...sketches]));
  await db.batch([
    // Sus bocetos se borran en cascada
    db.delete(request).where(inArray(request.id, idsOf(old))),
    db.delete(complaint).where(lt(complaint.createdAt, limit)),
  ]);
}

type Inbox = Pick<
  Awaited<ReturnType<typeof readInbox>>,
  "pending" | "appointments" | "openComplaints" | "now"
>;

// Una línea por cita de hoy o mañana y otra con lo pendiente. Vacío si no hay nada
export function describeDay({ pending, appointments, openComplaints, now }: Inbox) {
  const today = toDay(now);
  const lines = appointments.flatMap(({ name, startsAt }) => {
    if (!startsAt || toDay(startsAt) < today) {
      return [];
    }
    const day = toDay(startsAt) === today ? "Hoy" : "Mañana";
    return `${day}, ${formatTime(startsAt)}: ${firstName(name)}`;
  });
  if (pending.length > 0) {
    lines.push(`${pending.length} por atender`);
  }
  if (openComplaints > 0) {
    lines.push(`${openComplaints} en el Libro de Reclamaciones`);
  }
  return lines;
}

export async function sendDailyNotice() {
  const lines = describeDay(await readInbox());
  if (lines.length > 0) {
    await notify({ title: "Tu día en Inkyra", body: lines.join("\n"), url: "/admin" });
  }
}
