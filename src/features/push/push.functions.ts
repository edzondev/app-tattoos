import { queryOptions } from "@tanstack/react-query";
import { env } from "cloudflare:workers";

import { db } from "@/db";
import { pushSubscription } from "@/db/schema";
import { adminFn } from "@/features/auth/auth.functions";

import { pushSubscriptionSchema } from "./push.schema";
import { sendPush } from "./push.server";

export const getVapidPublicKey = adminFn().handler(() => env.VAPID_PUBLIC_KEY);

export const vapidKeyQuery = queryOptions({
  queryKey: ["vapid-key"],
  queryFn: () => getVapidPublicKey(),
  // Es fija: basta con pedirla una vez
  staleTime: Infinity,
});

export const savePushSubscription = adminFn({ method: "POST" })
  .validator(pushSubscriptionSchema)
  .handler(async ({ data, context }) => {
    const row = { ...data.keys, userId: context.admin.id };
    await db
      .insert(pushSubscription)
      .values({ endpoint: data.endpoint, ...row })
      .onConflictDoUpdate({ target: pushSubscription.endpoint, set: row });
  });

export const sendTestPush = adminFn({ method: "POST" }).handler(() =>
  sendPush({
    title: "Los avisos funcionan",
    body: "Así te llegará cada solicitud nueva.",
    url: "/admin",
  }),
);
