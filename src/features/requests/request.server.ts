import { eq, inArray, or } from "drizzle-orm";

import { db } from "@/db";
import { booking, request } from "@/db/schema";
import { savePhoto } from "@/features/photos/photos.server";
import { readSettings } from "@/features/settings/settings.server";
import { attachSketch, findSketch } from "@/features/sketches/sketch.server";

import { signToken, verifyToken } from "./link.server";
import { estimatePrice } from "./price";
import type { RequestInput } from "./request.schema";
import { changeStatus, claimSlot } from "./transitions.server";

export async function createRequest(input: RequestInput) {
  const { name, whatsapp, idea, zone, coverUp, quote, photo, workId, sketch } = input;
  const { pricing } = await readSettings();
  const range = estimatePrice(quote, pricing);

  const { id } = await db
    .insert(request)
    .values({
      name,
      whatsapp,
      idea,
      zone,
      coverUp,
      statusAt: new Date(),
      workId: await existingWork(workId),
      photoKey: photo && (await savePhoto("requests", photo)),
      ...(coverUp ? null : { ...quote, priceMin: range?.min, priceMax: range?.max }),
    })
    .returning({ id: request.id })
    .get();
  await attachSketch(sketch, id);
  return signToken(id);
}

// El trabajo pudo borrarse mientras la persona llenaba el formulario
async function existingWork(id: number | undefined) {
  const found = id && (await db.query.work.findFirst({ where: (work) => eq(work.id, id) }));
  return found ? found.id : null;
}

async function findRow(token: string) {
  const id = await verifyToken(token);
  return id === null
    ? null
    : ((await db.query.request.findFirst({ where: eq(request.id, id) })) ?? null);
}

// Solo lo que el cliente ve en su enlace. Su WhatsApp no sale de la base
export async function findRequest(token: string) {
  const row = await findRow(token);
  if (!row) {
    return null;
  }
  const {
    whatsapp: _whatsapp,
    photoKey: _photoKey,
    workId: _workId,
    offeredDates,
    ...visible
  } = row;
  const offered = (offeredDates ?? []).map((time) => new Date(time));
  const [settings, bookings, sketch] = await Promise.all([
    readSettings(),
    // Las horas que ya no puede elegir y, si la tiene, su propia cita
    db.query.booking.findMany({
      where: or(inArray(booking.startsAt, offered), eq(booking.requestId, row.id)),
    }),
    findSketch(row.id),
  ]);
  const { payHolder, payNumber, whatsapp, address, cancelPolicy, reviewUrl } = settings;
  const now = new Date();

  return {
    ...visible,
    expired: row.expiresAt !== null && row.expiresAt < now,
    dates: offered.map((date) => ({
      date,
      free: date > now && !bookings.some(({ startsAt }) => startsAt.getTime() === date.getTime()),
    })),
    appointment: bookings.find(({ requestId }) => requestId === row.id)?.startsAt ?? null,
    payHolder,
    payNumber,
    cancelPolicy,
    reviewUrl,
    sketch,
    studioWhatsapp: whatsapp,
    // La dirección es solo para quien ya tiene su cita
    address: row.status === "booked" ? address : "",
  };
}

export type ClientRequest = NonNullable<Awaited<ReturnType<typeof findRequest>>>;

export async function claimDeposit(token: string, date: Date) {
  const row = await findRow(token);
  if (!row?.offeredDates?.includes(date.getTime()) || date < new Date()) {
    throw new Error("Esa fecha no se ofreció");
  }
  return { claimed: await claimSlot(row.id, date), name: row.name, deposit: row.deposit };
}

export async function askNewDates(token: string) {
  const row = await findRow(token);
  if (!row) {
    throw new Error("Enlace inválido");
  }
  await changeStatus(row.id, ["quoted"], { status: "new" });
  return row.name;
}
