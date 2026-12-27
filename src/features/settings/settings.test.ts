import { env } from "cloudflare:workers";
import { afterEach, expect, it } from "vitest";

import { db } from "@/db";
import { settings } from "@/db/schema";

import { DEFAULT_SETTINGS } from "./settings.schema";
import { readSettings } from "./settings.server";

afterEach(async () => {
  await db.delete(settings);
});

const migrate = async () => {
  const migration = env.TEST_MIGRATIONS.find(({ name }) => name === "0006_realism.sql");
  await env.DB.batch((migration?.queries ?? []).map((query) => env.DB.prepare(query)));
};

const save = (table: object) =>
  env.DB.prepare("insert into settings (id, data) values (1, ?)")
    .bind(
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        payHolder: "Rosa",
        pricing: { ...DEFAULT_SETTINGS.pricing, table },
      }),
    )
    .run();

const { realism, ...before } = DEFAULT_SETTINGS.pricing.table;
const fill = [realism[0], realism[1], { min: 600, max: 900 }];

it("los ajustes guardados antes de realismo parten del precio de relleno", async () => {
  await save({ ...before, fill });
  await expect(readSettings()).rejects.toThrow();
  await migrate();
  expect(await readSettings()).toMatchObject({
    payHolder: "Rosa",
    pricing: { table: { line: before.line, fill, realism: fill } },
  });
});

it("no pisa un precio de realismo ya guardado", async () => {
  await save({ ...before, realism: fill });
  await migrate();
  expect((await readSettings()).pricing.table.realism).toEqual(fill);
});
