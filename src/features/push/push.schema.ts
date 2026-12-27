import * as z from "zod/mini";

export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }),
  keys: z.object({
    p256dh: z.string().check(z.minLength(1)),
    auth: z.string().check(z.minLength(1)),
  }),
});
