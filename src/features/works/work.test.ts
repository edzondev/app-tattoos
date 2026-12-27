import { exports } from "cloudflare:workers";
import { afterEach, expect, it } from "vitest";

import { db } from "@/db";
import { request, work } from "@/db/schema";

import { createWork, deleteWork, readWorks } from "./work.server";

const PNG = Uint8Array.fromBase64(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
);

const open = (path: string) =>
  exports.default.fetch(`http://localhost:5173${path}`, { headers: { host: "localhost:5173" } });

afterEach(async () => {
  await db.delete(request);
  await db.delete(work);
});

it("un trabajo se ve en la portada con su foto y desaparece al borrarlo", async () => {
  await createWork({
    photo: new File([PNG], "a.png", { type: "image/png" }),
    zone: "leg",
    detail: "shade",
    cm: 14,
    price: 380,
  });
  const [saved] = await readWorks();
  const id = saved?.id ?? 0;

  expect(await (await open("/")).text()).toContain(`/trabajos/${id}`);
  const photo = await open(`/trabajos/${id}`);
  expect(photo.headers.get("content-type")).toBe("image/webp");
  await photo.body?.cancel();
  expect(await (await open(`/cotizar?trabajo=${id}`)).text()).toContain("algo como este trabajo");

  // Una solicitud que lo usó como referencia no impide borrarlo
  await db.insert(request).values({
    name: "Rosa",
    whatsapp: "987654321",
    idea: "Algo así",
    zone: "leg",
    coverUp: false,
    workId: id,
  });
  await deleteWork(id);
  expect((await open(`/trabajos/${id}`)).status).toBe(404);
  expect(await db.query.request.findFirst()).toMatchObject({ workId: null });
});

it("sin precio, la portada no lo promete en el título", async () => {
  const work = {
    photo: new File([PNG], "a.png", { type: "image/png" }),
    zone: "leg",
    detail: "shade",
    cm: 14,
  } as const;
  await createWork({ ...work, price: 380 });
  expect(await (await open("/")).text()).toContain("Trabajos con su precio");
  await createWork({ ...work, price: null });
  expect(await (await open("/")).text()).not.toContain("Trabajos con su precio");
});
