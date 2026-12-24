import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { waitUntil } from "cloudflare:workers";
import { z } from "zod";

import { sendPush } from "@/features/push/push.server";
import { formatDateTime } from "@/lib/lima";

import { formatSoles, ZONE_LABELS } from "./labels";
import { requestSchema } from "./request.schema";
import { askNewDates, claimDeposit, createRequest, findRequest } from "./request.server";
import { isHuman } from "./turnstile.server";

// Pública. Devuelve el enlace privado de la solicitud
export const submitRequest = createServerFn({ method: "POST" })
  .validator((form: FormData) => requestSchema.parse(Object.fromEntries(form)))
  .handler(async ({ data }) => {
    if (!(await isHuman(data["cf-turnstile-response"], getRequestIP()))) {
      throw new Error("Turnstile rechazó el envío");
    }
    const token = await createRequest(data);
    waitUntil(
      sendPush({
        title: `${data.name} mandó una idea`,
        body: `${ZONE_LABELS[data.zone]}: ${data.idea.slice(0, 100)}`,
        url: "/admin",
      }),
    );
    return token;
  });

// Pública. La firma del enlace es la llave
export const getRequest = createServerFn()
  .validator(z.string())
  .handler(({ data: token }) => findRequest(token));

// Pública. "Ya yapeé": aparta la fecha y avisa al tatuador. Devuelve `false` si se la ganaron
export const claimRequest = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), date: z.date() }))
  .handler(async ({ data: { token, date } }) => {
    const { claimed, name, deposit } = await claimDeposit(token, date);
    if (claimed) {
      waitUntil(
        sendPush({
          title: `${name} dice que yapeó ${formatSoles(deposit ?? 0)}`,
          body: `Mira tu app. Quiere el ${formatDateTime(date)}`,
          url: "/admin",
        }),
      );
    }
    return claimed;
  });

// Pública. La cotización venció o le ganaron todas las fechas
export const requestNewDates = createServerFn({ method: "POST" })
  .validator(z.string())
  .handler(async ({ data: token }) => {
    const name = await askNewDates(token);
    waitUntil(
      sendPush({ title: `${name} pide fechas nuevas`, body: "Entra a cotizar.", url: "/admin" }),
    );
  });
