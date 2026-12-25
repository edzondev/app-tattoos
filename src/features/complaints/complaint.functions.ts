import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";
import { waitUntil } from "cloudflare:workers";

import { adminFn } from "@/features/auth/auth.functions";
import { sendPush } from "@/features/push/push.server";
import { isHuman } from "@/features/requests/turnstile.server";
import { formatDay } from "@/lib/lima";

import { answerSchema, complaintSchema } from "./complaint.schema";
import { answerComplaint, createComplaint, readComplaints } from "./complaint.server";

// Pública. Devuelve la hoja completa para que la persona la imprima
export const submitComplaint = createServerFn({ method: "POST" })
  .validator((form: FormData) => complaintSchema.parse(Object.fromEntries(form)))
  .handler(async ({ data }) => {
    if (!(await isHuman(data["cf-turnstile-response"], getRequestIP()))) {
      throw new Error("Turnstile rechazó el envío");
    }
    const saved = await createComplaint(data);
    waitUntil(
      sendPush({
        title: "Alguien escribió en el Libro de Reclamaciones",
        body: `Respóndele hasta el ${formatDay(saved.deadline)}.`,
        url: "/admin/reclamos",
      }),
    );
    return saved;
  });

export const getComplaints = adminFn().handler(readComplaints);

export const respondComplaint = adminFn({ method: "POST" })
  .validator(answerSchema)
  .handler(({ data: { id, response } }) => answerComplaint(id, response));
