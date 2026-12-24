import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

import { db } from "@/db";
import { pushSubscription } from "@/db/schema";
import {
  getVapidPublicKey,
  savePushSubscription,
  sendTestPush,
} from "@/features/push/push.functions";

import { signIn } from "../../../test/session";

const ORIGIN = "http://localhost:5173";

const request = (path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);
  headers.set("host", "localhost:5173");
  return exports.default.fetch(ORIGIN + path, { redirect: "manual", ...init, headers });
};

// Llama a la función como lo haría cualquiera desde fuera, sin pasar por la página
const call = (fn: { url: string }, method: "GET" | "POST", headers?: Headers, body?: string) => {
  const all = new Headers(headers);
  all.set("origin", ORIGIN);
  all.set("x-tsr-serverFn", "true");
  if (body) {
    all.set("content-type", "application/json");
  }
  return request(fn.url, { method, headers: all, body });
};

// Agrega aquí cada función nueva del panel
const ADMIN_FUNCTIONS = [
  ["getVapidPublicKey", getVapidPublicKey, "GET"],
  ["savePushSubscription", savePushSubscription, "POST"],
  ["sendTestPush", sendTestPush, "POST"],
] as const;

describe("funciones del panel", () => {
  it.each(ADMIN_FUNCTIONS)("%s responde 401 sin sesión", async (_name, fn, method) => {
    expect((await call(fn, method)).status).toBe(401);
  });

  it.each(ADMIN_FUNCTIONS)("%s responde 401 a un correo no autorizado", async (_n, fn, method) => {
    const { headers } = await signIn("extrano@example.com");
    expect((await call(fn, method, headers)).status).toBe(401);
    expect(await db.select().from(pushSubscription)).toHaveLength(0);
  });

  it("atiende a un correo autorizado", async () => {
    const { headers } = await signIn("papa@example.com");
    expect((await call(getVapidPublicKey, "GET", headers)).status).toBe(200);
  });

  it("rechaza llamadas desde otro sitio aunque haya sesión", async () => {
    const { headers } = await signIn("papa@example.com");
    headers.set("sec-fetch-site", "cross-site");
    expect((await call(sendTestPush, "POST", headers)).status).toBe(403);
  });
});

describe("página del panel", () => {
  it("manda al login sin sesión", async () => {
    const response = await request("/admin");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("/login");
  });

  it("abre con sesión y trae las cabeceras de seguridad", async () => {
    const { headers } = await signIn("papa@example.com");
    const response = await request("/admin", { headers });
    expect(response.status).toBe(200);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
