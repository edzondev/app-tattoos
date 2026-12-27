import { bindings, defineConfig, triggers } from "cf/config";

import * as entrypoint from "./src/server.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "inkyra",
    entrypoint,
    compatibilityDate: "2026-12-24",
    domains: ["inkyra.app", "www.inkyra.app"],
    // La base vive en Newark. Lejos de ella, cada consulta tardaba 144 ms
    placement: { region: "aws:us-east-1" },
    triggers: [triggers.scheduled({ schedule: "0 13 * * *" })],
    observability: { enabled: true, traces: { enabled: true } },
    env: {
      DB: bindings.d1({ id: "8f5330cd-30c7-4860-943b-952c38c07ef3", name: "inkyra" }),
      PRIVATE_BUCKET: bindings.r2({ name: "inkyra-private" }),
      IMAGES: bindings.images(),
      AI: bindings.ai(),
      EMAIL: bindings.sendEmail({ allowedSenderAddresses: ["panel@avisos.inkyra.app"] }),
      // Correos con acceso al panel, separados por comas. También reciben los avisos
      ADMIN_EMAILS: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
      // Firma los enlaces privados. Cambiarlo invalida los que ya se enviaron
      LINK_SECRET: bindings.secret(),
      TURNSTILE_SECRET_KEY: bindings.secret(),
      VAPID_PUBLIC_KEY: bindings.secret(),
      VAPID_PRIVATE_KEY: bindings.secret(),
    },
  },
});
