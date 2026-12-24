import { exports } from "cloudflare:workers";
import { expect, it } from "vitest";

it("manda www a la dirección principal y conserva la ruta", async () => {
  const response = await exports.default.fetch("https://www.inkyra.app/login?a=1", {
    redirect: "manual",
  });
  expect(response.status).toBe(301);
  expect(response.headers.get("location")).toBe("https://inkyra.app/login?a=1");
});
