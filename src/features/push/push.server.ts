import { buildPushPayload } from "@block65/webcrypto-web-push";
import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { pushSubscription } from "@/db/schema";

const vapid = {
  subject: "https://inkyra.app",
  publicKey: env.VAPID_PUBLIC_KEY,
  privateKey: env.VAPID_PRIVATE_KEY,
};

export type PushNotification = { title: string; body: string; url: string };

// Avisa a todos los celulares registrados y devuelve cuántos lo recibieron
export async function sendPush(notification: PushNotification) {
  const subscriptions = await db.select().from(pushSubscription);

  const delivered = await Promise.all(
    subscriptions.map(async ({ endpoint, p256dh, auth }) => {
      try {
        const payload = await buildPushPayload(
          // Urgencia alta: es lo que despierta a Android con la pantalla bloqueada
          { data: notification, options: { ttl: 86_400, urgency: "high" } },
          { endpoint, expirationTime: null, keys: { p256dh, auth } },
          vapid,
        );
        const response = await fetch(endpoint, payload);
        // 404 y 410: el celular desinstaló la app o quitó el permiso
        if (response.status === 404 || response.status === 410) {
          await db.delete(pushSubscription).where(eq(pushSubscription.endpoint, endpoint));
        } else if (!response.ok) {
          console.error({ message: "push rechazado", status: response.status });
        }
        return response.ok;
      } catch (error) {
        console.error({ message: "push fallido", error: String(error) });
        return false;
      }
    }),
  );

  return delivered.filter(Boolean).length;
}
