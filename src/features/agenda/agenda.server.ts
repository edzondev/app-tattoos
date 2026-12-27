import { and, eq, gte, isNull, lt } from "drizzle-orm";

import { db } from "@/db";
import { booking, request } from "@/db/schema";
import { readSettings } from "@/features/settings/settings.server";
import { addDays, toDate, toDay, weekdayOf } from "@/lib/lima";

const dayRange = (from: string, to: string) =>
  and(gte(booking.startsAt, toDate(from, "00:00")), lt(booking.startsAt, toDate(to, "00:00")));

// La semana de lunes a domingo que contiene el día pedido
export async function readWeek(day: string | undefined) {
  const today = toDay(new Date());
  const selected = day ?? today;
  const monday = addDays(selected, -((weekdayOf(selected) + 6) % 7));

  const [{ weekdays, hours }, rows] = await Promise.all([
    readSettings(),
    db
      .select({
        startsAt: booking.startsAt,
        label: booking.label,
        client: {
          id: request.id,
          name: request.name,
          idea: request.idea,
          zone: request.zone,
          cm: request.cm,
          status: request.status,
          price: request.price,
          deposit: request.deposit,
        },
      })
      .from(booking)
      .leftJoin(request, eq(request.id, booking.requestId))
      .where(dayRange(monday, addDays(monday, 7))),
  ]);

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const booked = rows.filter(({ startsAt }) => toDay(startsAt) === date);
    const works = weekdays.includes(weekdayOf(date));
    const taken = new Set(booked.map(({ startsAt }) => startsAt.getTime()));
    const free = works
      ? hours.map((hour) => toDate(date, hour)).filter((slot) => !taken.has(slot.getTime()))
      : [];
    // Un bloqueo no se muestra como cita: sin cliente ni nota, es una hora cerrada
    const appointments = booked.filter(({ client, label }) => client ?? label);
    return {
      date,
      works,
      blocked: booked.length > appointments.length,
      slots: [
        ...appointments,
        ...free.map((startsAt) => ({ startsAt, label: null, client: null })),
      ].toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
    };
  });
  return { today, selected, days };
}

export type AgendaDay = Awaited<ReturnType<typeof readWeek>>["days"][number];

export const addNote = (startsAt: Date, label: string) =>
  db.insert(booking).values({ startsAt, label });

// Solo borra lo anotado a mano. La cita de un cliente se cancela desde su caso
export const removeNote = (startsAt: Date) =>
  db.delete(booking).where(and(eq(booking.startsAt, startsAt), isNull(booking.requestId)));

// Cerrar un día es ocupar sus horas libres. Las citas que ya tenía se quedan
export async function closeDay(day: string) {
  const { hours } = await readSettings();
  await db
    .insert(booking)
    .values(hours.map((hour) => ({ startsAt: toDate(day, hour) })))
    .onConflictDoNothing();
}

export const openDay = (day: string) =>
  db
    .delete(booking)
    .where(and(dayRange(day, addDays(day, 1)), isNull(booking.requestId), isNull(booking.label)));
