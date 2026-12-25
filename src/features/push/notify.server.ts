import { env } from "cloudflare:workers";

import { SITE_URL } from "@/lib/site";

import { sendPush } from "./push.server";
import type { PushNotification } from "./push.server";

// Android puede retrasar o perder una notificación. El correo es el respaldo
async function sendEmails({ title, body, url }: PushNotification) {
  const inboxes = env.ADMIN_EMAILS.split(",").map((email) => email.trim());
  await Promise.all(
    inboxes.map(async (to) => {
      try {
        await env.EMAIL.send({
          from: { email: "panel@avisos.inkyra.app", name: "Inkyra" },
          to,
          subject: title,
          text: `${body}\n\n${SITE_URL}${url}`,
        });
      } catch (error) {
        console.error({ message: "correo fallido", error: String(error) });
      }
    }),
  );
}

// Todo lo que el tatuador tiene que saber sale por aquí. Nunca falla: solo lo registra
export async function notify(notification: PushNotification) {
  await Promise.all([sendPush(notification), sendEmails(notification)]);
}
