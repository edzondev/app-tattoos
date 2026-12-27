import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, "src/routeTree.gen.ts"],
  rules: {
    // Drizzle recibe el esquema entero como objeto, y `cf` el Worker.
    // `zod/mini` se importa así para que solo viaje al celular lo que se usa
    "import/no-namespace": ["error", { ignore: ["*schema", "./src/server.ts", "zod/mini"] }],
    // React acepta manejadores async en onClick
    "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
    // En HTML el valor correcto es "utf-8"
    "unicorn/text-encoding-identifier-case": "off",
  },
  overrides: [
    // `redirect()` y `notFound()` se lanzan, y no son un Error
    {
      files: ["src/routes/**", "src/**/*.functions.ts"],
      rules: { "typescript/only-throw-error": "off" },
    },
  ],
});
