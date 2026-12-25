import { and, eq, inArray, isNotNull, lt, or } from "drizzle-orm";

import { db } from "@/db";
import { complaint, request } from "@/db/schema";
import { readInbox } from "@/features/cases/case.server";
import { deletePhotos } from "@/features/photos/photos.server";
import { sendPush } from "@/features/push/push.server";
import { firstName } from "@/features/requests/labels";
import { formatTime, toDay } from "@/lib/lima";

const DAY_MS = 86_400_000;
const KEEP_DAYS = 90;
// También es lo que la ley pide conservar el Libro de Reclamaciones
const RECORD_YEARS = 2;
// D1 acepta 100 valores por consulta. Lo que sobre sale al día siguiente
const BATCH = 90;

// Lo prometido en la política de privacidad: fotos borradas a los 90 días del cierre
export async function deleteOldPhotos() {
  const limit = new Date(Date.now() - KEEP_DAYS * DAY_MS);
  const old = await db
    .select({ id: request.id, photoKey: request.photoKey })
    .from(request)
    .where(
      and(
        isNotNull(request.photoKey),
        or(
          and(inArray(request.status, ["done", "closed"]), lt(request.statusAt, limit)),
          and(eq(request.status, "quoted"), lt(request.expiresAt, limit)),
        ),
      ),
    )
    .limit(BATCH);
  if (old.length === 0) {
    return;
  }
  await deletePhotos(old.flatMap(({ photoKey }) => photoKey ?? []));
  await db
    .update(request)
    .set({ photoKey: null })
    .where(
      inArray(
        request.id,
        old.map(({ id }) => id),
      ),
    );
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
  const photos = old.flatMap(({ photoKey }) => photoKey ?? []);
  if (photos.length > 0) {
    await deletePhotos(photos);
  }
  await db.batch([
    db.delete(request).where(
      inArray(
        request.id,
        old.map(({ id }) => id),
      ),
    ),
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
    await sendPush({ title: "Tu día en Inkyra", body: lines.join("\n"), url: "/admin" });
  }
}
