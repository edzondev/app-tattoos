import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { request, sketch } from "@/db/schema";
import { deleteOldPhotos } from "@/features/daily/daily.server";
import { signToken } from "@/features/requests/link.server";
import { requestSketch } from "@/features/requests/request.functions";
import { findRequest } from "@/features/requests/request.server";

import { describeSketch } from "./sketch.server";

const ORIGIN = "http://localhost:5173";
const headers = { host: "localhost:5173", origin: ORIGIN };
// PNG real de 1 × 1
const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const DAY_MS = 86_400_000;

const run = vi.spyOn(env.AI, "run");
// El tipo de `run` cambia con cada modelo: aquí solo importa cuál se pidió
const models = () => run.mock.calls.map(([model]) => String(model).split("-").at(-1));

async function newRequest(changes: Partial<typeof request.$inferInsert> = {}) {
  const { id } = await db
    .insert(request)
    .values({
      name: "Rosa Quispe",
      whatsapp: "987654321",
      idea: "Una rosa",
      zone: "arm",
      coverUp: false,
      detail: "line",
      color: false,
      statusAt: new Date(),
      ...changes,
    })
    .returning({ id: request.id })
    .get();
  return { id, token: await signToken(id) };
}

// Lo pide como el navegador, desde fuera
const ask = (token: string, idea = "Una rosa con espinas") =>
  exports.default.fetch(ORIGIN + requestSketch.url, {
    method: "POST",
    headers: { ...headers, "x-tsr-serverFn": "true", "content-type": "application/json" },
    body: JSON.stringify({
      t: {
        t: 10,
        i: 0,
        p: {
          k: ["data"],
          v: [
            {
              t: 10,
              i: 1,
              p: {
                k: ["token", "idea"],
                v: [
                  { t: 1, s: token },
                  { t: 1, s: idea },
                ],
              },
              o: 0,
            },
          ],
        },
        o: 0,
      },
      f: 63,
      m: [],
    }),
  });

const open = (path: string) => exports.default.fetch(ORIGIN + path, { headers });

beforeEach(() => {
  run.mockReset();
  run.mockResolvedValue({ image: PNG });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(async () => {
  await db.delete(request);
});

describe("boceto con IA", () => {
  it("lo dibuja, lo guarda en privado y solo abre con el enlace de su dueño", async () => {
    const { token } = await newRequest();
    const other = await newRequest();
    await ask(token);

    const found = await findRequest(token);
    expect(found).toMatchObject({ sketches: [expect.any(Number)], sketchesLeft: 1 });
    const [id] = found?.sketches ?? [];

    const image = await open(`/s/${token}/bocetos/${id}`);
    expect(image.status).toBe(200);
    expect(image.headers.get("cache-control")).toBe("private, no-store");
    expect(image.headers.get("content-type")).toBe("image/webp");
    expect((await open(`/s/${other.token}/bocetos/${id}`)).status).toBe(404);
    expect((await open(`/s/1-inventado/bocetos/${id}`)).status).toBe(404);
  });

  it("permite 2 por solicitud aunque lleguen varios toques a la vez", async () => {
    const { token } = await newRequest();
    await Promise.all([ask(token), ask(token), ask(token), ask(token)]);
    expect(await db.$count(sketch)).toBe(2);
    expect(run).toHaveBeenCalledTimes(2);
    expect((await findRequest(token))?.sketchesLeft).toBe(0);
  });

  it("usa el modelo bueno 5 veces, luego el ligero, y para a los 20 del día", async () => {
    const { id } = await newRequest();
    const fill = (count: number) =>
      db.insert(sketch).values(Array.from({ length: count }, () => ({ requestId: id })));

    await fill(4);
    await ask((await newRequest()).token);
    await ask((await newRequest()).token);
    expect(models()).toEqual(["9b", "4b"]);

    await fill(14);
    const { token } = await newRequest();
    expect((await findRequest(token))?.sketchesLeft).toBe(0);
    await ask(token);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("si falla el modelo bueno, dibuja el ligero", async () => {
    run.mockRejectedValueOnce(new Error("3040: Out of capacity"));
    const { token } = await newRequest();
    await ask(token);
    expect(models()).toEqual(["9b", "4b"]);
    expect((await findRequest(token))?.sketches).toHaveLength(1);
  });

  it("si fallan los dos, la solicitud sigue viva y no gasta el intento", async () => {
    run.mockRejectedValue(new Error("3036: Account limited"));
    const { token } = await newRequest();
    await ask(token);
    expect(await findRequest(token)).toMatchObject({
      status: "new",
      sketches: [],
      sketchesLeft: 2,
    });
  });

  it.each([
    ["de un cover-up", { coverUp: true }],
    ["cuando ya se cotizó", { status: "quoted" }],
  ] as const)("no dibuja %s", async (_, changes) => {
    const { token } = await newRequest(changes);
    await ask(token);
    expect(run).not.toHaveBeenCalled();
    expect((await findRequest(token))?.sketchesLeft).toBe(0);
  });

  it("no dibuja con un enlace inventado ni con un texto vacío", async () => {
    const { token } = await newRequest();
    await ask("1-inventado");
    await ask(token, "  ");
    expect(run).not.toHaveBeenCalled();
  });

  it("pide el estilo que eligió el cliente", () => {
    const text = describeSketch("Un colibrí", { detail: "shade", color: true });
    expect(text).toContain("whip shading");
    expect(text).toContain("color palette");
    expect(text).toContain("Un colibrí");
  });

  it("se borra a los 90 días del cierre, junto con su imagen", async () => {
    const statusAt = new Date(Date.now() - 91 * DAY_MS);
    const closed = await newRequest({ status: "closed", statusAt });
    const recent = await newRequest();
    await env.PRIVATE_BUCKET.put("sketches/viejo", "x");
    await db.insert(sketch).values([
      { requestId: closed.id, photoKey: "sketches/viejo" },
      { requestId: recent.id, photoKey: "sketches/nuevo" },
    ]);
    await deleteOldPhotos();
    expect(await env.PRIVATE_BUCKET.head("sketches/viejo")).toBeNull();
    expect(await db.query.sketch.findMany()).toMatchObject([{ requestId: recent.id }]);
  });
});
