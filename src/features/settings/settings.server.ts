import { db } from "@/db";
import { settings } from "@/db/schema";

import { settingsSchema } from "./settings.schema";
import type { Settings } from "./settings.schema";

const ROW_ID = 1;

export async function readSettings() {
  const row = await db.query.settings.findFirst();
  return settingsSchema.parse(row?.data ?? {});
}

export async function writeSettings(data: Settings) {
  await db
    .insert(settings)
    .values({ id: ROW_ID, data })
    .onConflictDoUpdate({ target: settings.id, set: { data } });
}
