import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { waitUntil } from "cloudflare:workers";
import { z } from "zod";

import { sendPush } from "@/features/push/push.server";

import { ZONE_LABELS } from "./labels";
import { requestSchema } from "./request.schema";
import { createRequest, findRequest } from "./request.server";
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
