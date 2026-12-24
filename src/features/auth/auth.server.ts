import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { env } from "cloudflare:workers";

import { db } from "@/db";
import * as schema from "@/db/schema";

const DAY = 60 * 60 * 24;

const adminEmails = new Set(env.ADMIN_EMAILS.split(",").map((email) => email.trim().toLowerCase()));

const isAdmin = (user: { email: string; emailVerified: boolean }) =>
  user.emailVerified && adminEmails.has(user.email.toLowerCase());

export const auth = betterAuth({
  appName: "Inkyra",
  secret: env.BETTER_AUTH_SECRET,
  baseURL: {
    allowedHosts: ["localhost:*", "inkyra.coolsubdomain.workers.dev", "inkyra.app"],
    protocol: import.meta.env.DEV ? "http" : "https",
  },
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    },
  },
  account: { encryptOAuthTokens: true },
  session: { expiresIn: 90 * DAY, updateAge: DAY },
  advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
  databaseHooks: {
    user: {
      create: {
        // Quien no está en la lista ni siquiera llega a tener cuenta
        before: async (user) => {
          if (!isAdmin(user)) {
            throw new APIError("FORBIDDEN");
          }
        },
      },
    },
  },
});

// La lista se revisa en cada petición: al quitar un correo, su sesión deja de servir
export async function getAdmin(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  return session && isAdmin(session.user) ? session.user : null;
}
