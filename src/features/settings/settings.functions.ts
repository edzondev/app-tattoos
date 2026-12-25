import { createServerFn } from "@tanstack/react-start";

import { adminFn } from "@/features/auth/auth.functions";

import { canQuote, hasLegalData, settingsSchema } from "./settings.schema";
import { readSettings, writeSettings } from "./settings.server";

export const getSettings = adminFn().handler(readSettings);

export const saveSettings = adminFn({ method: "POST" })
  .validator(settingsSchema)
  .handler(({ data }) => writeSettings(data));

// Pública: solo lo que ya se muestra en la portada
export const getPublicSettings = createServerFn().handler(async () => {
  const settings = await readSettings();
  const { pricing, depositPercent, depositMin, whatsapp } = settings;
  return {
    pricing,
    depositPercent,
    depositMin,
    whatsapp,
    // Los buscadores entran cuando el tatuador ya puede cotizar y los textos legales están completos
    listed: canQuote(settings) && hasLegalData(settings),
  };
});

// Pública: la ley pide decir quién es el responsable
export const getProvider = createServerFn().handler(async () => {
  const { legalName, ruc, legalAddress, email } = await readSettings();
  return { legalName, ruc, legalAddress, email };
});
