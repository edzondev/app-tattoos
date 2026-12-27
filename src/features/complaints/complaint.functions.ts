import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { waitUntil } from "cloudflare:workers";

import { adminFn } from "@/features/auth/auth.functions";
import { notify } from "@/features/push/notify.server";
import { assertHuman } from "@/features/turnstile/turnstile.server";
import { formatDay } from "@/lib/lima";

import { answerSchema, complaintSchema } from "./complaint.schema";
import type { ComplaintDraft } from "./complaint.schema";
import { answerComplaint, createComplaint, readComplaints } from "./complaint.server";

// Pública. Devuelve la hoja completa para que la persona la imprima
export const submitComplaint = createServerFn({ method: "POST" })
  .validator((draft: ComplaintDraft) => complaintSchema.parse(draft))
  .handler(async ({ data }) => {
    await assertHuman(data.turnstile);
    const saved = await createComplaint(data);
    waitUntil(
      notify({
        title: "Alguien escribió en el Libro de Reclamaciones",
        body: `Respóndele hasta el ${formatDay(saved.deadline)}.`,
        url: "/admin/reclamos",
      }),
    );
    return saved;
  });

export const getComplaints = adminFn().handler(readComplaints);

export const complaintsQuery = queryOptions({
  queryKey: ["complaints"],
  queryFn: () => getComplaints(),
});

export const respondComplaint = adminFn({ method: "POST" })
  .validator(answerSchema)
  .handler(({ data: { id, response } }) => answerComplaint(id, response));
