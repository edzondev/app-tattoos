import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach } from "vitest";

import { db } from "@/db";
import { user } from "@/db/schema";

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

// Lo demás cuelga del usuario y se borra en cascada
afterEach(async () => {
  await db.delete(user);
});
