import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { waitUntil } from "cloudflare:workers";
import * as z from "zod/mini";

import { notify } from "@/features/push/notify.server";
import { assertHuman } from "@/features/turnstile/turnstile.server";
import { fromFormData } from "@/lib/form-data";
import { formatDateTime } from "@/lib/lima";

import { formatSoles, ZONE_LABELS } from "./labels";
import { forgetLink, readMyLink, rememberLink } from "./link.server";
import { requestSchema } from "./request.schema";
import { askNewDates, claimDeposit, createRequest, findRequest } from "./request.server";

// Pública. Devuelve el enlace privado de la solicitud
export const submitRequest = createServerFn({ method: "POST" })
  .validator((form: FormData) => fromFormData(requestSchema, form))
  .handler(async ({ data }) => {
    await assertHuman(data.turnstile);
    const token = await createRequest(data);
    waitUntil(
      notify({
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
  .handler(async ({ data: token }) => {
    const found = await findRequest(token);
    if (found && !["done", "closed"].includes(found.status)) {
      rememberLink(token);
    } else {
      forgetLink(token);
    }
    if (!found) {
      throw notFound();
    }
    return found;
  });

export const requestQuery = (token: string) =>
  queryOptions({ queryKey: ["request", token], queryFn: () => getRequest({ data: token }) });

// Pública. El enlace de la última solicitud que abrió este navegador
export const getMyLink = createServerFn().handler(readMyLink);

export const myLinkQuery = queryOptions({
  queryKey: ["my-link"],
  queryFn: () => getMyLink(),
  staleTime: 0,
});

// Pública. "Ya yapeé": aparta la fecha y avisa al tatuador. Devuelve `false` si se la ganaron
export const claimRequest = createServerFn({ method: "POST" })
  .validator(z.object({ token: z.string(), date: z.date() }))
  .handler(async ({ data: { token, date } }) => {
    const { claimed, name, deposit } = await claimDeposit(token, date);
    if (claimed) {
      waitUntil(
        notify({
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
      notify({ title: `${name} pide fechas nuevas`, body: "Entra a cotizar.", url: "/admin" }),
    );
  });
