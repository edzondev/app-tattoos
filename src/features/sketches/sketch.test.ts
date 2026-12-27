import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { request, sketch } from "@/db/schema";
import { readCase, readInbox } from "@/features/cases/case.server";
import { deleteOldPhotos } from "@/features/daily/daily.server";
import { signToken } from "@/features/requests/link.server";
import { submitRequest } from "@/features/requests/request.functions";
import { findRequest } from "@/features/requests/request.server";
import { toFormData } from "@/lib/form-data";
import { DAY_MS } from "@/lib/lima";
import { open, post, readToken } from "@/test/post";

import { describeSketch } from "./sketch.ai.server";
import { drawSketch } from "./sketch.functions";
import { countSketchesLeft } from "./sketch.server";

// PNG real de 1 × 1
const PNG = Uint8Array.fromBase64(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
);
const IMAGE_URL = "https://imagenes.example/boceto.webp";
const NOW = new Date("2027-03-15T15:00:00Z");
const ago = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

const run = vi.spyOn(env.AI, "run");
let human = true;

const DATA = {
  idea: "Una rosa con espinas",
  quote: { cm: 12, detail: "shade", color: true },
  turnstile: "comprobante",
} as const;

const draw = async (changes: object = {}) =>
  readToken(await post(drawSketch.url, { ...DATA, ...changes }));

const submit = async (changes: object = {}) =>
  readToken(
    await post(
      submitRequest.url,
      toFormData({
        ...DATA,
        coverUp: false,
        zone: "forearm",
        sketch: "",
        name: "Rosa Prueba",
        whatsapp: "987654321",
        consent: true,
        ...changes,
      }),
    ),
  );

const fill = (count: number, createdAt = NOW) =>
  db.insert(sketch).values(Array.from({ length: count }, () => ({ createdAt })));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  human = true;
  run.mockReset();
  run.mockResolvedValue({ state: "Completed", result: { image: IMAGE_URL } });
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) =>
    url === IMAGE_URL
      ? new Response(PNG, { headers: { "content-type": "image/png" } })
      : Response.json({ success: human }),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(async () => {
  vi.useRealTimers();
  await db.batch([db.delete(sketch), db.delete(request)]);
});

describe("boceto con IA", () => {
  it("llega con la solicitud: lo ven el cliente y el tatuador", async () => {
    const drawn = await draw();
    const token = await submit({ sketch: drawn });
    const id = Number.parseInt(token, 10);

    expect((await findRequest(token))?.sketch).toBe(drawn);
    expect((await readCase(id))?.sketch).toBe(drawn);
    expect((await readInbox()).pending).toMatchObject([{ id, sketch: drawn }]);
  });

  it("solo abre con su llave, que no sirve para abrir una solicitud", async () => {
    const drawn = await draw();
    const id = Number.parseInt(drawn, 10);
    const image = await open(`/bocetos/${drawn}`);
    expect(image.status).toBe(200);
    expect(image.headers.get("cache-control")).toBe("private, no-store");
    expect(image.headers.get("content-type")).toBe("image/webp");

    await db.insert(request).values({
      id,
      name: "Otra persona",
      whatsapp: "987654321",
      idea: "Un lobo",
      zone: "arm",
      coverUp: false,
      detail: "line",
      color: false,
      statusAt: NOW,
    });
    expect(await findRequest(drawn)).toBeNull();
    expect((await open(`/bocetos/${await signToken(id)}`)).status).toBe(404);
    expect((await open("/bocetos/1-inventado")).status).toBe(404);
  });

  it("una llave inválida o ya usada no frena la solicitud", async () => {
    const drawn = await draw();
    const owner = await submit({ sketch: drawn });
    const copy = await submit({ sketch: drawn });
    const fake = await submit({ sketch: "1-inventado" });
    expect((await findRequest(owner))?.sketch).toBe(drawn);
    expect(await findRequest(copy)).toMatchObject({ status: "new", sketch: null });
    expect(await findRequest(fake)).toMatchObject({ status: "new", sketch: null });
  });

  it("a la IA solo le llega la idea, nunca los datos de la persona", async () => {
    await draw({ name: "Rosa Prueba", whatsapp: "987654321", photo: "foto" });
    const [model, input] = run.mock.calls[0] ?? [];
    expect(model).toBe("openai/gpt-image-2.6-sunburst");
    expect(input).toMatchObject({ quality: "high", size: "1024x1024" });
    expect(JSON.stringify(input)).toContain(DATA.idea);
    expect(JSON.stringify(input)).not.toMatch(/Rosa Prueba|987654321|foto|comprobante/);
  });

  it("no dibuja sin comprobar que es una persona ni con un texto vacío", async () => {
    human = false;
    expect(await draw()).toBe("");
    human = true;
    expect(await draw({ idea: "  " })).toBe("");
    expect(run).not.toHaveBeenCalled();
    expect(await db.$count(sketch)).toBe(0);
  });

  it("para a los 10 del día aunque lleguen varios toques a la vez", async () => {
    await fill(8);
    await Promise.all([draw(), draw(), draw(), draw()]);
    expect(run).toHaveBeenCalledTimes(2);
    expect(await db.$count(sketch)).toBe(10);
    expect(await countSketchesLeft()).toBe(0);
  });

  it("para a los 65 del mes y vuelve a empezar el mes siguiente", async () => {
    await fill(64, new Date("2027-03-02T15:00:00Z"));
    expect(await countSketchesLeft()).toBe(1);
    expect(await draw()).not.toBe("");
    expect(await draw()).toBe("");
    expect(run).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2027-04-01T00:00:00Z"));
    expect(await countSketchesLeft()).toBe(10);
  });

  it.each([
    ["se niega", "AiGatewayError: 7003: User Input Error", false],
    ["falla", "AiGatewayError: 402: Insufficient wholesale credits", true],
  ])("si la IA %s, avisa y el intento cuenta", async (_, message, isError) => {
    run.mockRejectedValue(new Error(message));
    const response = await post(drawSketch.url, DATA);
    expect(response.headers.has("x-tss-serialized")).toBe(true);
    expect((await response.text()).includes("wholesale")).toBe(isError);
    expect(await countSketchesLeft()).toBe(9);
    expect(await submit()).not.toBe("");
  });

  it("la idea manda y lo elegido solo completa lo que ella no dice", () => {
    const text = describeSketch({ ...DATA, idea: "El ángel caído, realista" });
    expect(text).toContain("El ángel caído, realista");
    expect(text).toContain("smooth, layered shading");
    expect(text).toContain("Ink: full color");
    expect(text).toContain("about 12 cm");
  });

  it.each([
    ["realism", "tattoo realism, as described above"],
    ["unsure", "the one that suits the idea best"],
  ] as const)("con %s pide su técnica", (detail, technique) => {
    expect(describeSketch({ ...DATA, quote: { ...DATA.quote, detail } })).toContain(
      `already sets a style: ${technique}.`,
    );
  });

  it("borra los de solicitudes cerradas hace 90 días y los que nadie envió en 32", async () => {
    const closed = Number.parseInt(await submit(), 10);
    const active = Number.parseInt(await submit(), 10);
    await db.update(request).set({ status: "closed", statusAt: ago(91) });
    await db.update(request).set({ status: "new" }).where(eq(request.id, active));
    await env.PRIVATE_BUCKET.put("sketches/cerrado", "x");
    await env.PRIVATE_BUCKET.put("sketches/olvidado", "x");
    await db.insert(sketch).values([
      { requestId: closed, photoKey: "sketches/cerrado" },
      { requestId: active, photoKey: "sketches/activo", createdAt: ago(200) },
      { photoKey: "sketches/olvidado", createdAt: ago(33) },
      { photoKey: "sketches/reciente", createdAt: ago(31) },
    ]);
    await deleteOldPhotos();
    const kept = await db.query.sketch.findMany();
    expect(kept.map(({ photoKey }) => photoKey)).toEqual(["sketches/activo", "sketches/reciente"]);
    expect(await env.PRIVATE_BUCKET.head("sketches/cerrado")).toBeNull();
    expect(await env.PRIVATE_BUCKET.head("sketches/olvidado")).toBeNull();
  });
});
