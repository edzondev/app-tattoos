import { env, exports } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { complaint, request, settings } from "@/db/schema";
import { deleteOldRecords } from "@/features/daily/daily.server";
import { DEFAULT_PRICING } from "@/features/requests/price";
import { describeBusiness } from "@/features/settings/business";
import { settingsSchema } from "@/features/settings/settings.schema";
import { writeSettings } from "@/features/settings/settings.server";

import { submitComplaint } from "./complaint.functions";
import { complaintSchema } from "./complaint.schema";
import { answerComplaint, createComplaint, readComplaints } from "./complaint.server";
import { answerMailUrl, formatNumber } from "./labels";

const ORIGIN = "http://localhost:5173";
const headers = { host: "localhost:5173", origin: ORIGIN };

const VALID = {
  kind: "claim",
  name: "Rosa Prueba",
  document: "12345678",
  address: "Calle de prueba 1",
  phone: "987 654 321",
  email: "rosa@example.com",
  amount: "66,50",
  description: "Tatuaje en el antebrazo",
  detail: "La cita se canceló",
  demand: "Que devuelvan el adelanto",
  confirmed: "true",
  "cf-turnstile-response": "comprobante",
};

const LEGAL = {
  legalName: "Nombre de Prueba",
  ruc: "10123456789",
  legalAddress: "Jirón de prueba 2",
  email: "estudio@example.com",
};
const READY = { weekdays: [6], hours: ["10:00"], payHolder: "Prueba", payNumber: "912345678" };

function submit(changes: Record<string, string> = {}) {
  const body = new FormData();
  for (const [name, value] of Object.entries({ ...VALID, ...changes })) {
    body.set(name, value);
  }
  return exports.default.fetch(ORIGIN + submitComplaint.url, {
    method: "POST",
    headers: { ...headers, "x-tsr-serverFn": "true" },
    body,
  });
}

const page = async (path: string) =>
  (await exports.default.fetch(ORIGIN + path, { headers })).text();

let human = true;

beforeEach(() => {
  human = true;
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ success: human }));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await db.delete(complaint);
  await db.delete(request);
  await db.delete(settings);
});

describe("Libro de Reclamaciones", () => {
  it("registra la hoja con todos los datos del formato", async () => {
    await submit();
    expect(await readComplaints()).toMatchObject([
      { kind: "claim", phone: "987654321", amount: 66.5, item: "service", answeredAt: null },
    ]);
  });

  it.each([
    ["sin el conforme", { confirmed: "" }],
    ["sin correo", { email: "" }],
    ["sin documento", { document: "12" }],
    ["sin pedido", { demand: "" }],
    ["con un monto que no es número", { amount: "mucho" }],
  ])("no registra una hoja %s", async (_case, changes) => {
    await submit(changes);
    expect(await db.$count(complaint)).toBe(0);
  });

  it("no registra nada si no es una persona", async () => {
    human = false;
    await submit();
    expect(await db.$count(complaint)).toBe(0);
  });

  it("numera y pone la fecha límite a 15 días hábiles", async () => {
    const { id } = await createComplaint(complaintSchema.parse(VALID));
    // Viernes en Lima, aunque en UTC ya sea sábado
    await db
      .update(complaint)
      .set({ createdAt: new Date("2027-01-09T03:00:00Z") })
      .where(eq(complaint.id, id));
    const [row] = await readComplaints();
    expect(row?.deadline).toBe("2027-01-29");
    expect(row && formatNumber(row)).toBe(`N.º ${String(id).padStart(9, "0")}-2027`);
  });

  it("guarda una sola respuesta y prepara el correo", async () => {
    const row = await createComplaint(complaintSchema.parse(VALID));
    await answerComplaint(row.id, "Te devolvimos el adelanto");
    await expect(answerComplaint(row.id, "Otra")).rejects.toThrow("ya tiene respuesta");
    expect((await readComplaints())[0]?.response).toBe("Te devolvimos el adelanto");

    const url = answerMailUrl(row, "Te devolvimos & listo", LEGAL);
    expect(url).toContain("mailto:rosa%40example.com?subject=Respuesta");
    expect(decodeURIComponent(url)).toContain("Te devolvimos & listo");
    expect(url).not.toContain(" ");
  });
});

describe("borrado a los 2 años", () => {
  it("borra solicitudes, su foto y reclamos viejos, y deja los demás", async () => {
    const old = new Date();
    old.setUTCFullYear(old.getUTCFullYear() - 2, old.getUTCMonth(), old.getUTCDate() - 1);
    const base = { whatsapp: "987654321", idea: "Una rosa", zone: "arm", coverUp: false } as const;
    await env.PRIVATE_BUCKET.put("requests/antigua", "x");
    await db.insert(request).values([
      {
        ...base,
        name: "Antigua",
        createdAt: old,
        statusAt: old,
        photoKey: "requests/antigua",
      },
      { ...base, name: "Reciente", createdAt: old, statusAt: new Date() },
    ]);
    const { id } = await createComplaint(complaintSchema.parse(VALID));
    await createComplaint(complaintSchema.parse({ ...VALID, name: "Reciente" }));
    await db.update(complaint).set({ createdAt: old }).where(eq(complaint.id, id));

    await deleteOldRecords();

    expect(await db.query.request.findMany()).toMatchObject([{ name: "Reciente" }]);
    expect(await readComplaints()).toMatchObject([{ name: "Reciente" }]);
    expect(await env.PRIVATE_BUCKET.head("requests/antigua")).toBeNull();
  });
});

describe("salida en buscadores", () => {
  it("se oculta mientras falten los datos legales", async () => {
    await writeSettings(settingsSchema.parse(READY));
    const html = await page("/");
    expect(html).toContain('content="noindex"');
    expect(html).not.toContain("application/ld+json");
  });

  it("aparece cuando todo está completo y dice quién responde", async () => {
    await writeSettings(settingsSchema.parse({ ...READY, ...LEGAL, address: "Dirección privada" }));
    const html = await page("/");
    expect(html).not.toContain('content="noindex"');
    expect(html).toContain("application/ld+json");
    expect(html).not.toContain("Dirección privada");

    for (const path of ["/privacidad", "/libro-de-reclamaciones"]) {
      const legal = await page(path);
      expect(legal).toContain("RUC 10123456789");
      expect(legal).toContain("Jirón de prueba 2");
      expect(legal).not.toContain("Dirección privada");
    }
  });

  it("describe el negocio con el rango real de precios", () => {
    expect(describeBusiness({ pricing: DEFAULT_PRICING, whatsapp: "" })).toMatchObject({
      "@type": "TattooParlor",
      priceRange: "S/ 100 - S/ 800",
    });
  });
});
