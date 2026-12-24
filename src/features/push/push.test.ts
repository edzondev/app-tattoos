import { afterEach, expect, it, vi } from "vitest";

import { db } from "@/db";
import { pushSubscription } from "@/db/schema";

import { signIn } from "../../../test/session";
import { sendPush } from "./push.server";

const base64Url = (bytes: Uint8Array) =>
  bytes.toBase64({ alphabet: "base64url", omitPadding: true });

async function addPhone(name: string, userId: string) {
  const { publicKey } = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const endpoint = `https://push.example.com/${name}`;
  await db.insert(pushSubscription).values({
    endpoint,
    userId,
    p256dh: base64Url(new Uint8Array(await crypto.subtle.exportKey("raw", publicKey))),
    auth: base64Url(crypto.getRandomValues(new Uint8Array(16))),
  });
  return endpoint;
}

afterEach(() => vi.restoreAllMocks());

it("avisa a cada celular y olvida los que ya no existen", async () => {
  const { id } = await signIn("papa@example.com");
  const active = await addPhone("activo", id);
  const gone = await addPhone("desinstalado", id);
  const down = await addPhone("caido", id);
  const status: Record<string, number> = { [active]: 201, [gone]: 410, [down]: 503 };
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (url) => new Response(null, { status: status[String(url)] }));

  const delivered = await sendPush({ title: "Hola", body: "Prueba", url: "/admin" });

  expect(delivered).toBe(1);
  expect(fetchMock).toHaveBeenCalledTimes(3);
  const remaining = await db.select().from(pushSubscription);
  expect(remaining.map((row) => row.endpoint).sort()).toEqual([active, down].sort());
});
