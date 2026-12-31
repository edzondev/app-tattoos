import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { request } from "@/db/schema";
import { toFormData } from "@/lib/form-data";
import { open, post, readToken } from "@/test/post";

import { getMyLink, submitRequest } from "./request.functions";

// PNG real de 1 × 1
const PNG = Uint8Array.fromBase64(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
);

const VALID = {
  idea: "Una rosa con espinas",
  zone: "forearm",
  quote: { cm: 12, detail: "line", color: false },
  coverUp: false,
  sketch: "",
  name: "Rosa Prueba",
  whatsapp: "+51 987 654 321",
  consent: true,
  turnstile: "comprobante",
};

const submit = (changes: object = {}, headers?: Record<string, string>) =>
  post(submitRequest.url, toFormData({ ...VALID, ...changes }), headers);

const openLink = (token: string) => open(`/s/${token}`);
const home = async (cookie: string) => (await open("/", { cookie })).text();

let human = true;

beforeEach(() => {
  human = true;
  // Turnstile es lo único que sale a internet
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({ success: human }));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await db.delete(request);
});

describe("enviar una solicitud", () => {
  it("la guarda, calcula el rango en el servidor y devuelve un enlace que abre", async () => {
    const response = await submit({ priceMin: 1, priceMax: 1 });
    expect(response.status).toBe(200);

    const [saved] = await db.select().from(request);
    expect(saved).toMatchObject({
      name: "Rosa Prueba",
      whatsapp: "987654321",
      priceMin: 180,
      priceMax: 240,
      photoKey: null,
    });
    // De esta fecha dependen el "hace 5 min" del panel y el borrado a los 2 años
    expect(Date.now() - (saved?.statusAt.getTime() ?? 0)).toBeLessThan(60_000);

    const page = await openLink(await readToken(response));
    expect(page.status).toBe(200);
    expect(page.headers.get("cache-control")).toBe("private, no-store");
    const html = await page.text();
    expect(html).toContain("Una rosa con espinas");
    expect(html).not.toContain("987654321");
  });

  it("vuelve a codificar la foto y la deja en el bucket privado", async () => {
    await submit({ photo: new File([PNG], "a.png", { type: "image/png" }) });
    const [saved] = await db.select().from(request);
    const stored = await env.PRIVATE_BUCKET.get(saved?.photoKey ?? "");
    const bytes = new Uint8Array((await stored?.arrayBuffer()) ?? new ArrayBuffer(0));
    expect(new TextDecoder().decode(bytes.slice(8, 12))).toBe("WEBP");
  });

  it("no guarda tamaño ni rango en un cover-up", async () => {
    await submit({ coverUp: true, photo: new File([PNG], "a.png", { type: "image/png" }) });
    const [saved] = await db.select().from(request);
    expect(saved).toMatchObject({ coverUp: true, cm: null, priceMin: null, priceMax: null });
  });

  it.each([
    ["sin consentimiento", { consent: false }],
    ["con un WhatsApp incompleto", { whatsapp: "98765" }],
    ["con una zona inventada", { zone: "cara" }],
    ["con un tamaño imposible", { quote: { ...VALID.quote, cm: 500 } }],
    ["un cover-up sin foto", { coverUp: true }],
    ["con un archivo que no es una foto", { photo: new File(["<svg/>"], "a.png") }],
  ])("rechaza el envío %s", async (_, changes) => {
    expect(await readToken(await submit(changes))).toBe("");
    expect(await db.$count(request)).toBe(0);
  });

  it("rechaza a quien no pasa Turnstile", async () => {
    human = false;
    expect(await readToken(await submit())).toBe("");
    expect(await readToken(await submit({ turnstile: "" }))).toBe("");
    expect(await db.$count(request)).toBe(0);
  });

  it("rechaza envíos desde otra web", async () => {
    expect((await submit({}, { origin: "https://otra.example" })).status).toBe(403);
    expect(await db.$count(request)).toBe(0);
  });
});

describe("enlace privado", () => {
  it("no abre con un id sin firma, con la firma de otra solicitud ni con una inventada", async () => {
    const first = await readToken(await submit());
    const second = await readToken(await submit());
    const [id = ""] = first.split("-");
    const signature = second.slice(second.indexOf("-") + 1);

    for (const token of [id, `${id}-${signature}`, `${id}-${"A".repeat(43)}`, `INK-${id}`]) {
      const response = await openLink(token);
      expect(response.status, token).toBe(404);
      expect(await response.text()).not.toContain("Una rosa con espinas");
    }
  });

  it("la portada recuerda la solicitud abierta y la olvida cuando termina", async () => {
    const token = await readToken(await submit());
    const cookie = (await openLink(token)).headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/HttpOnly/i);
    const [pair = ""] = cookie.split(";");
    // El HTML de la portada es el mismo para todos: el enlace se pide después, en el navegador
    expect(await home(pair)).not.toContain(`/s/${token}`);
    expect(await home("")).not.toContain("Mi solicitud");
    const mine = await open(getMyLink.url, { cookie: pair, "x-tsr-serverFn": "true" });
    expect(await mine.text()).toContain(token);
    const anonymous = await open(getMyLink.url, { "x-tsr-serverFn": "true" });
    expect(await anonymous.text()).not.toContain(token);
    // Una firma inventada no llega a la página
    expect(await home(`solicitud=1-${"A".repeat(43)}`)).not.toContain("Mi solicitud");
    const forged = await open(getMyLink.url, {
      cookie: `solicitud=1-${"A".repeat(43)}`,
      "x-tsr-serverFn": "true",
    });
    expect(await forged.text()).not.toContain(token);

    await db.update(request).set({ status: "done" });
    // Abrirla ya terminada solo hace olvidar esa misma
    expect(
      (await open(`/s/${token}`, { cookie: "solicitud=otra" })).headers.has("set-cookie"),
    ).toBe(false);
    const forgotten = await open(`/s/${token}`, { cookie: pair });
    expect(forgotten.headers.get("set-cookie")).toMatch(/^solicitud=;/);
  });
});
