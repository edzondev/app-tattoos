import { and, eq, gt, inArray, notInArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { booking, request } from "@/db/schema";

import type { Status } from "./status";

type Change = Partial<typeof request.$inferInsert> & { status: Status };

// Único lugar donde cambia el estado. Si la solicitud ya no está en `from`, no toca nada:
// dos toques seguidos o dos celulares a la vez no se pisan
export async function changeStatus(id: number, from: Array<Status>, change: Change) {
  const [changed] = await db.batch([
    db
      .update(request)
      .set({ ...change, statusAt: new Date() })
      .where(and(eq(request.id, id), inArray(request.status, from)))
      .returning({ id: request.id }),
    // Suelta la hora apartada si el estado nuevo ya no la necesita
    db.delete(booking).where(
      inArray(
        booking.requestId,
        db
          .select({ id: request.id })
          .from(request)
          .where(
            and(
              eq(request.id, id),
              notInArray(request.status, ["deposit_claimed", "booked", "done"]),
            ),
          ),
      ),
    ),
  ]);
  if (changed.length === 0) {
    throw new Error("La solicitud ya cambió de estado");
  }
}

// Aparta la hora y marca el pago en un solo paso. `false`: otra persona tomó esa hora antes
export async function claimSlot(id: number, startsAt: Date) {
  const now = new Date();
  const stillQuoted = and(
    eq(request.id, id),
    eq(request.status, "quoted"),
    gt(request.expiresAt, now),
  );
  try {
    const [, claimed] = await db.batch([
      // Si la hora está ocupada, choca con la clave primaria y no se guarda nada
      db.insert(booking).select(
        db
          .select({
            startsAt: sql<Date>`${startsAt.getTime() / 1000}`.as("starts_at"),
            requestId: request.id,
            label: sql<null>`null`.as("label"),
          })
          .from(request)
          .where(stillQuoted),
      ),
      db
        .update(request)
        .set({ status: "deposit_claimed", statusAt: now, depositMissing: false })
        .where(stillQuoted)
        .returning({ id: request.id }),
    ]);
    if (claimed.length === 0) {
      throw new Error("La cotización ya no está vigente");
    }
    return true;
  } catch (error) {
    if (await db.$count(booking, eq(booking.startsAt, startsAt))) {
      return false;
    }
    throw error;
  }
}
