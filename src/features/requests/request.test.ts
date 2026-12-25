import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { request } from "@/db/schema";

import { submitRequest } from "./request.functions";

const ORIGIN = "http://localhost:5173";
const headers = { host: "localhost:5173", origin: ORIGIN };

// PNG real de 1 × 1
const PNG = Uint8Array.fromBase64(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
);

const VALID = {
  idea: "Una rosa con espinas",
  zone: "forearm",
  cm: "12",
  detail: "line",
  color: "false",
  name: "Rosa Prueba",
  whatsapp: "+51 987 654 321",
  consent: "true",
  "cf-turnstile-response": "comprobante",
};

// Envía el formulario como lo haría cualquiera desde fuera, sin pasar por la página
function submit(changes: Record<string, string | File> = {}, extra: Record<string, string> = {}) {
  const body = new FormData();
  for (const [name, value] of Object.entries({ ...VALID, ...changes })) {
    body.set(name, value);
  }
  return exports.default.fetch(ORIGIN + submitRequest.url, {
    method: "POST",
    headers: { ...headers, "x-tsr-serverFn": "true", ...extra },
    body,
  });
}

const open = (token: string) => exports.default.fetch(`${ORIGIN}/s/${token}`, { headers });

// Start responde 200 también en los errores: lo que cuenta es si entregó un enlace
const readToken = async (response: Response) => {
  const [token] = /\d+-[\w-]{43}/.exec(await response.text()) ?? [];
  return token ?? "";
};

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
    const response = await submit({ priceMin: "1", priceMax: "1" });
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

    const page = await open(await readToken(response));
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
    await submit({ coverUp: "true", photo: new File([PNG], "a.png", { type: "image/png" }) });
    const [saved] = await db.select().from(request);
    expect(saved).toMatchObject({ coverUp: true, cm: null, priceMin: null, priceMax: null });
  });

  it.each([
    ["sin consentimiento", { consent: "" }],
    ["con un WhatsApp incompleto", { whatsapp: "98765" }],
    ["con una zona inventada", { zone: "cara" }],
    ["con un tamaño imposible", { cm: "500" }],
    ["un cover-up sin foto", { coverUp: "true" }],
    ["con un archivo que no es una foto", { photo: new File(["<svg/>"], "a.png") }],
  ])("rechaza el envío %s", async (_, changes) => {
    expect(await readToken(await submit(changes))).toBe("");
    expect(await db.$count(request)).toBe(0);
  });

  it("rechaza a quien no pasa Turnstile", async () => {
    human = false;
    expect(await readToken(await submit())).toBe("");
    expect(await readToken(await submit({ "cf-turnstile-response": "" }))).toBe("");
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
      const response = await open(token);
      expect(response.status, token).toBe(404);
      expect(await response.text()).not.toContain("Una rosa con espinas");
    }
  });
});
