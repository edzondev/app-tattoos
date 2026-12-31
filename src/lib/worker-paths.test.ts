import { expect, it } from "vitest";

import { isPublicCacheablePage, shouldRunAppWorker } from "./worker-paths";

it("deja pasar las páginas conocidas, el panel y las API", () => {
  expect(shouldRunAppWorker("/")).toBe(true);
  expect(shouldRunAppWorker("/cotizar")).toBe(true);
  expect(shouldRunAppWorker("/privacidad")).toBe(true);
  expect(shouldRunAppWorker("/libro-de-reclamaciones")).toBe(true);
  expect(shouldRunAppWorker("/login")).toBe(true);
  expect(shouldRunAppWorker("/admin")).toBe(true);
  expect(shouldRunAppWorker("/admin/agenda")).toBe(true);
  expect(shouldRunAppWorker("/admin/solicitudes/12")).toBe(true);
  expect(shouldRunAppWorker("/s/abc")).toBe(true);
  expect(shouldRunAppWorker("/api/auth/get-session")).toBe(true);
  expect(shouldRunAppWorker("/_serverFn/abc")).toBe(true);
  expect(shouldRunAppWorker("/trabajos/3")).toBe(true);
  expect(shouldRunAppWorker("/bocetos/abc")).toBe(true);
});

it("corta escaneos y rutas inventadas antes de TanStack", () => {
  expect(shouldRunAppWorker("/.env")).toBe(false);
  expect(shouldRunAppWorker("/wp-admin")).toBe(false);
  expect(shouldRunAppWorker("/.git/config")).toBe(false);
  expect(shouldRunAppWorker("/xmlrpc.php")).toBe(false);
  expect(shouldRunAppWorker("/favicon.ico")).toBe(false);
  expect(shouldRunAppWorker("/robots.txt")).toBe(false);
});

it("solo cachea HTML público sin datos de una persona", () => {
  expect(isPublicCacheablePage("/")).toBe(true);
  expect(isPublicCacheablePage("/privacidad")).toBe(true);
  expect(isPublicCacheablePage("/libro-de-reclamaciones")).toBe(true);
  expect(isPublicCacheablePage("/cotizar")).toBe(false);
  expect(isPublicCacheablePage("/login")).toBe(false);
  expect(isPublicCacheablePage("/admin")).toBe(false);
  expect(isPublicCacheablePage("/s/token")).toBe(false);
});
