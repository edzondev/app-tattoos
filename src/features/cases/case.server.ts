import { and, desc, eq, getTableColumns, gte, inArray, lt, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

import { db } from "@/db";
import { booking, request } from "@/db/schema";
import { freeSlots, suggestSlots } from "@/features/agenda/slots";
import { countOpenComplaints } from "@/features/complaints/complaint.server";
import { signToken } from "@/features/requests/link.server";
import type { Status } from "@/features/requests/status";
import { changeStatus } from "@/features/requests/transitions.server";
import { canQuote, hasLegalData } from "@/features/settings/settings.schema";
import { readSettings } from "@/features/settings/settings.server";
import { lastSketchId, signSketch } from "@/features/sketches/sketch.server";
import { SITE_URL } from "@/lib/site";

import type { CaseAction } from "./case.schema";
import { sortInbox } from "./inbox";

const DAY_MS = 86_400_000;
const HISTORY_SIZE = 100;

async function selectCases(where: SQL | undefined, limit = 500) {
  const { photoKey: _photoKey, ...columns } = getTableColumns(request);
  const rows = await db
    .select({
      ...columns,
      photoKey: request.photoKey,
      startsAt: booking.startsAt,
      sketchId: lastSketchId,
    })
    .from(request)
    .leftJoin(booking, eq(booking.requestId, request.id))
    .where(where)
    .orderBy(desc(request.statusAt))
    .limit(limit);
  return Promise.all(
    rows.map(async ({ photoKey, sketchId, ...row }) => ({
      ...row,
      hasPhoto: photoKey !== null,
      sketch: sketchId && (await signSketch(sketchId)),
      link: `${SITE_URL}/s/${await signToken(row.id)}`,
    })),
  );
}

export type Case = Awaited<ReturnType<typeof selectCases>>[number];

export async function readInbox() {
  const now = new Date();
  const rows = await selectCases(
    inArray(request.status, ["new", "quoted", "deposit_claimed", "booked"]),
  );
  const settings = await readSettings();
  return {
    ...sortInbox(rows, now),
    now,
    artistName: settings.artistName,
    ready: canQuote(settings),
    legalReady: hasLegalData(settings),
    openComplaints: await countOpenComplaints(),
  };
}

export const readHistory = () =>
  selectCases(
    or(
      inArray(request.status, ["done", "closed"]),
      and(eq(request.status, "quoted"), lt(request.expiresAt, new Date())),
    ),
    HISTORY_SIZE,
  );

async function readFreeSlots() {
  const now = new Date();
  const taken = await db.query.booking.findMany({ where: gte(booking.startsAt, now) });
  return freeSlots(
    await readSettings(),
    taken.map(({ startsAt }) => startsAt),
    now,
  );
}

export async function readCase(id: number) {
  const [found] = await selectCases(eq(request.id, id));
  if (!found) {
    return null;
  }
  const settings = await readSettings();
  const slots = await readFreeSlots();
  const { depositPercent, depositMin, artistName } = settings;
  return {
    ...found,
    now: new Date(),
    slots,
    suggestedDates: suggestSlots(slots),
    depositRules: { depositPercent, depositMin },
    artistName,
    ready: canQuote(settings),
  };
}

export type CaseDetail = NonNullable<Awaited<ReturnType<typeof readCase>>>;

const expiry = (validDays: number) => new Date(Date.now() + validDays * DAY_MS);

async function assertFree(dates: Array<Date>) {
  const free = new Set((await readFreeSlots()).map((date) => date.getTime()));
  if (!dates.every((date) => free.has(date.getTime()))) {
    throw new Error("Una de las fechas ya no está libre");
  }
}

export async function sendQuote(id: number, price: number, deposit: number, dates: Array<Date>) {
  await assertFree(dates);
  const { validDays } = await readSettings();
  // Desde `closed` es la forma de reabrir un caso
  await changeStatus(id, ["new", "quoted", "closed"], {
    status: "quoted",
    price,
    deposit,
    offeredDates: dates.map((date) => date.getTime()).toSorted((a, b) => a - b),
    expiresAt: expiry(validDays),
    depositMissing: false,
  });
}

const TRANSITIONS: Record<CaseAction, { from: Array<Status>; to: Status }> = {
  // Sigue cotizada: solo reinicia las 24 horas de espera
  remind: { from: ["quoted"], to: "quoted" },
  arrived: { from: ["deposit_claimed"], to: "booked" },
  missing: { from: ["deposit_claimed"], to: "quoted" },
  finish: { from: ["booked"], to: "done" },
  close: { from: ["new", "quoted", "deposit_claimed", "booked"], to: "closed" },
};

export async function runCaseAction(id: number, action: CaseAction) {
  const { from, to } = TRANSITIONS[action];
  const { validDays } = await readSettings();
  await changeStatus(id, from, {
    status: to,
    // El plazo corre de nuevo: pudo vencer mientras se revisaba el pago
    ...(action === "missing" ? { depositMissing: true, expiresAt: expiry(validDays) } : null),
  });
}

export async function moveBooking(id: number, date: Date) {
  await assertFree([date]);
  // Solo existe una hora apartada si el caso está por confirmar, confirmado o terminado
  const moved = await db
    .update(booking)
    .set({ startsAt: date })
    .where(eq(booking.requestId, id))
    .returning();
  if (moved.length === 0) {
    throw new Error("Este caso no tiene una cita");
  }
}
