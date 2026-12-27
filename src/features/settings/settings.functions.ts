import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import { adminFn } from "@/features/auth/auth.functions";

import { canQuote, hasLegalData, settingsSchema } from "./settings.schema";
import { readSettings, writeSettings } from "./settings.server";

export const getSettings = adminFn().handler(readSettings);

export const settingsQuery = queryOptions({ queryKey: ["settings"], queryFn: () => getSettings() });

export const saveSettings = adminFn({ method: "POST" })
  .validator(settingsSchema)
  .handler(({ data }) => writeSettings(data));

// Pública: solo lo que ya se muestra en la portada
export const getPublicSettings = createServerFn().handler(async () => {
  const settings = await readSettings();
  const { pricing, depositPercent, depositMin, whatsapp, cancelPolicy } = settings;
  return {
    pricing,
    depositPercent,
    depositMin,
    whatsapp,
    cancelPolicy,
    // Los buscadores entran cuando el tatuador ya puede cotizar y los textos legales están completos
    listed: canQuote(settings) && hasLegalData(settings),
  };
});

export const publicSettingsQuery = queryOptions({
  queryKey: ["public-settings"],
  queryFn: () => getPublicSettings(),
});

// Pública: la ley pide decir quién es el responsable
export const getProvider = createServerFn().handler(async () => {
  const { legalName, ruc, legalAddress, email } = await readSettings();
  return { legalName, ruc, legalAddress, email };
});

export const providerQuery = queryOptions({ queryKey: ["provider"], queryFn: () => getProvider() });
