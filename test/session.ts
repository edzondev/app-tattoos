import { betterAuth } from "better-auth/minimal";
import { testUtils } from "better-auth/plugins";

import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/features/auth/auth.server";

const testAuth = betterAuth({ ...auth.options, plugins: [testUtils()] });

// Guarda el usuario directo en la base, sin pasar por la lista de correos
export async function signIn(email: string, emailVerified = true) {
  const id = crypto.randomUUID();
  await db.insert(user).values({ id, name: "Prueba", email, emailVerified });
  const { test } = await testAuth.$context;
  const { headers } = await test.login({ userId: id });
  headers.set("host", "localhost:5173");
  return { id, headers };
}
