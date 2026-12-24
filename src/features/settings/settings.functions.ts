import { createServerFn } from "@tanstack/react-start";

import { adminFn } from "@/features/auth/auth.functions";

import { settingsSchema } from "./settings.schema";
import { readSettings, writeSettings } from "./settings.server";

export const getSettings = adminFn().handler(readSettings);

export const saveSettings = adminFn({ method: "POST" })
  .validator(settingsSchema)
  .handler(({ data }) => writeSettings(data));

// Pública: solo lo que ya se muestra en la portada
export const getPublicSettings = createServerFn().handler(async () => {
  const { pricing, depositPercent, depositMin, whatsapp } = await readSettings();
  return { pricing, depositPercent, depositMin, whatsapp };
});
