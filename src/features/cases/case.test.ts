import { env, exports } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { booking, request, settings } from "@/db/schema";
import { addNote, closeDay, openDay, readWeek, removeNote } from "@/features/agenda/agenda.server";
import { deleteOldPhotos, describeDay } from "@/features/daily/daily.server";
import { signToken } from "@/features/requests/link.server";
import { askNewDates, claimDeposit, findRequest } from "@/features/requests/request.server";
import { settingsSchema } from "@/features/settings/settings.schema";
import { writeSettings } from "@/features/settings/settings.server";
import { addDays, toDate, toDay } from "@/lib/lima";

import worker from "../../server";
import { moveBooking, readCase, readInbox, runCaseAction, sendQuote } from "./case.server";

const DAY_MS = 86_400_000;

async function newRequest(name = "Rosa Prueba") {
  const { id } = await db
    .insert(request)
    .values({ name, whatsapp: "987654321", idea: "Una rosa", zone: "forearm", coverUp: false })
    .returning({ id: request.id })
    .get();
  return { id, token: await signToken(id) };
}

const freeDates = async (id: number) => (await readCase(id))?.suggestedDates ?? [];

async function quoted(name?: string) {
  const created = await newRequest(name);
  const dates = await freeDates(created.id);
  await sendQuote(created.id, 220, 66, dates);
  const [first, second] = dates;
  if (!first || !second) {
    throw new Error("Faltan fechas en la prueba");
  }
  return { ...created, first, second };
}

const statusOf = async (id: number) =>
  (await db.query.request.findFirst({ where: eq(request.id, id) }))?.status;

beforeEach(async () => {
  await writeSettings(
    settingsSchema.parse({
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      hours: ["15:00", "10:00"],
      payHolder: "Titular de prueba",
      payNumber: "912345678",
      address: "Calle de prueba 123",
    }),
  );
});

afterEach(async () => {
  vi.useRealTimers();
  await db.delete(booking);
  await db.delete(request);
  await db.delete(settings);
});

describe("un caso completo", () => {
  it("va de la solicitud a terminado", async () => {
    const { id, token, first } = await quoted();

    const offer = await findRequest(token);
    expect(offer).toMatchObject({
      status: "quoted",
      price: 220,
      deposit: 66,
      expired: false,
      payNumber: "912345678",
      // Sin cita no se ve la dirección
      address: "",
    });
    expect(offer?.dates.map(({ free }) => free)).toEqual([true, true, true]);

    expect((await claimDeposit(token, first)).claimed).toBe(true);
    expect((await readInbox()).pending.map((row) => row.id)).toEqual([id]);

    await runCaseAction(id, "arrived");
    expect(await findRequest(token)).toMatchObject({
      status: "booked",
      appointment: first,
      address: "Calle de prueba 123",
    });

    await runCaseAction(id, "finish");
    expect(await statusOf(id)).toBe("done");
  });
});

describe("la misma hora para dos clientes", () => {
  it("solo la consigue uno, aunque toquen a la vez", async () => {
    const rosa = await quoted("Rosa");
    const luis = await quoted("Luis");
    expect(rosa.first).toEqual(luis.first);

    const results = await Promise.all([
      claimDeposit(rosa.token, rosa.first),
      claimDeposit(luis.token, luis.first),
    ]);
    expect(results.filter(({ claimed }) => claimed)).toHaveLength(1);
    expect(await db.$count(booking)).toBe(1);

    const statuses = [await statusOf(rosa.id), await statusOf(luis.id)];
    expect(statuses).toContain("deposit_claimed");
    expect(statuses).toContain("quoted");
  });

  it("al otro se le muestra como tomada", async () => {
    const rosa = await quoted("Rosa");
    const luis = await quoted("Luis");
    await claimDeposit(rosa.token, rosa.first);
    const dates = (await findRequest(luis.token))?.dates;
    expect(dates?.map(({ free }) => free)).toEqual([false, true, true]);
  });
});

describe("cambios que no corresponden", () => {
  it("un segundo «Ya yapeé» no aparta otra hora", async () => {
    const { token, first, second } = await quoted();
    await claimDeposit(token, first);
    await expect(claimDeposit(token, second)).rejects.toThrow();
    expect(await db.$count(booking)).toBe(1);
  });

  it("no acepta una fecha que no se ofreció ni una cotización vencida", async () => {
    const { token, first } = await quoted();
    await expect(claimDeposit(token, new Date(first.getTime() + 60_000))).rejects.toThrow();

    await db.update(request).set({ expiresAt: new Date(Date.now() - 1000) });
    expect((await findRequest(token))?.expired).toBe(true);
    await expect(claimDeposit(token, first)).rejects.toThrow();
    expect(await db.$count(booking)).toBe(0);
  });

  it.each(["arrived", "missing", "finish", "remind"] as const)(
    "«%s» no hace nada en una solicitud nueva",
    async (action) => {
      const { id } = await newRequest();
      await expect(runCaseAction(id, action)).rejects.toThrow();
      expect(await statusOf(id)).toBe("new");
    },
  );

  it("no cotiza un caso con cita ni con una hora ocupada", async () => {
    const { id, token, first, second } = await quoted("Rosa");
    await claimDeposit(token, first);
    await expect(sendQuote(id, 300, 90, [second])).rejects.toThrow();

    const luis = await newRequest("Luis");
    await expect(sendQuote(luis.id, 300, 90, [first])).rejects.toThrow();
  });
});

describe("cuando algo sale distinto", () => {
  it("«No llegó» suelta la hora y deja elegir otra vez", async () => {
    const { id, token, first } = await quoted();
    await claimDeposit(token, first);
    await runCaseAction(id, "missing");
    expect(await db.$count(booking)).toBe(0);
    expect(await findRequest(token)).toMatchObject({ status: "quoted", depositMissing: true });
    expect((await claimDeposit(token, first)).claimed).toBe(true);
  });

  it("cerrar un caso con cita suelta la hora, y se puede volver a cotizar", async () => {
    const { id, token, first } = await quoted();
    await claimDeposit(token, first);
    await runCaseAction(id, "arrived");
    await runCaseAction(id, "close");
    expect(await db.$count(booking)).toBe(0);
    await sendQuote(id, 200, 60, [first]);
    expect(await statusOf(id)).toBe("quoted");
  });

  it("pedir fechas nuevas lo devuelve a la bandeja con su precio", async () => {
    const { id, token } = await quoted();
    await askNewDates(token);
    expect((await readInbox()).pending).toMatchObject([{ id, status: "new", price: 220 }]);
  });

  it("cambia la fecha de una cita, pero no a una hora ocupada", async () => {
    const { id, token, first, second } = await quoted();
    await claimDeposit(token, first);
    await addNote(second, "Retoque de Marco");
    await expect(moveBooking(id, second)).rejects.toThrow();
    expect((await findRequest(token))?.appointment).toEqual(first);

    const [free] = await freeDates(id);
    await moveBooking(id, free ?? second);
    expect((await findRequest(token))?.appointment).toEqual(free);
  });
});

describe("bandeja", () => {
  it("pide recordar a las 24 horas y vuelve a esperar después de hacerlo", async () => {
    const { id } = await quoted();
    expect(await readInbox()).toMatchObject({ pending: [], waiting: [{ id }] });

    await db.update(request).set({ statusAt: new Date(Date.now() - DAY_MS) });
    expect(await readInbox()).toMatchObject({ pending: [{ id }], waiting: [] });

    await runCaseAction(id, "remind");
    expect(await readInbox()).toMatchObject({ pending: [], waiting: [{ id }] });
  });
});

describe("agenda", () => {
  it("cerrar un día quita sus horas libres y respeta la cita que ya tenía", async () => {
    const { id, token, first } = await quoted();
    const day = toDay(first);
    await claimDeposit(token, first);
    await closeDay(day);

    const readDay = async () => (await readWeek(day)).days.find(({ date }) => date === day);
    expect(await readDay()).toMatchObject({ blocked: true, slots: [{ client: { id } }] });
    expect((await freeDates(id)).map(toDay)).not.toContain(day);

    await openDay(day);
    expect(await readDay()).toMatchObject({ blocked: false });
    expect((await readDay())?.slots).toHaveLength(2);
  });

  it("quitar una nota no puede borrar la cita de un cliente", async () => {
    const { token, first } = await quoted();
    await claimDeposit(token, first);
    await removeNote(first);
    expect(await db.$count(booking)).toBe(1);
  });
});

async function requestWithPhoto(key: string, values: Partial<typeof request.$inferInsert>) {
  await env.PRIVATE_BUCKET.put(key, "foto");
  const { id } = await newRequest(key);
  await db
    .update(request)
    .set({ photoKey: key, ...values })
    .where(eq(request.id, id));
}

describe("tarea diaria", () => {
  it("corre completa desde el cron, sin errores", async () => {
    const logged = vi.spyOn(console, "error");
    await quoted();
    await worker.scheduled();
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();
  });

  it("resume las citas de hoy y mañana y lo pendiente", async () => {
    const { id, token, first } = await quoted("Rosa Quispe");
    await claimDeposit(token, first);
    await runCaseAction(id, "arrived");
    await newRequest("Luis");
    const tomorrow = toDate(addDays(toDay(new Date()), 1), "15:00");
    await db.update(booking).set({ startsAt: tomorrow });
    expect(describeDay(await readInbox())).toEqual([
      "Mañana, 3:00\u00A0p.\u00A0m.: Rosa",
      "1 por atender",
    ]);
  });

  it("borra las fotos a los 90 días del cierre y deja las demás", async () => {
    const old = new Date(Date.now() - 91 * DAY_MS);
    await requestWithPhoto("requests/cerrada", { status: "closed", statusAt: old });
    await requestWithPhoto("requests/vencida", { status: "quoted", statusAt: old, expiresAt: old });
    await requestWithPhoto("requests/reciente", { status: "done", statusAt: new Date() });
    await requestWithPhoto("requests/abierta", { status: "new", statusAt: old });

    await deleteOldPhotos();

    const { objects } = await env.PRIVATE_BUCKET.list({ prefix: "requests/" });
    const keys = objects.map(({ key }) => key);
    expect(keys).not.toContain("requests/cerrada");
    expect(keys).not.toContain("requests/vencida");
    expect(keys).toContain("requests/reciente");
    expect(keys).toContain("requests/abierta");
    expect(await db.$count(request, eq(request.photoKey, "requests/cerrada"))).toBe(0);
  });
});

describe("enlace del cliente", () => {
  it("muestra la cotización sin exponer su WhatsApp", async () => {
    const { token } = await quoted();
    const page = await exports.default.fetch(`http://localhost:5173/s/${token}`, {
      headers: { host: "localhost:5173" },
    });
    const html = await page.text();
    expect(html).toContain("Tu precio final");
    expect(html).toContain("Titular de prueba");
    expect(html).not.toContain("987654321");
  });
});
