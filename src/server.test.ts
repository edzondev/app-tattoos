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
