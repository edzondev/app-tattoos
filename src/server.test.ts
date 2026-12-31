import { exports } from "cloudflare:workers";
import { expect, it } from "vitest";

it.each([
  "https://www.inkyra.app/login?a=1",
  "http://www.inkyra.app/login?a=1",
  "http://inkyra.app/login?a=1",
])("manda %s a la dirección principal y conserva la ruta", async (url) => {
  const response = await exports.default.fetch(url, {
    redirect: "manual",
  });
  expect(response.status).toBe(301);
  expect(response.headers.get("location")).toBe("https://inkyra.app/login?a=1");
});

it.each([
  "https://inkyra.app/.env",
  "https://inkyra.app/wp-admin",
  "https://inkyra.app/.git/config",
])("responde %s con un 404 corto, sin la página de TanStack", async (url) => {
  const response = await exports.default.fetch(url);
  expect(response.status).toBe(404);
  expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
  expect(await response.text()).toBe("Not Found");
});
