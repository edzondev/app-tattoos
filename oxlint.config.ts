import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, "src/routeTree.gen.ts"],
  rules: {
    // Drizzle recibe el esquema entero como objeto, y `cf` el Worker
    "import/no-namespace": ["error", { ignore: ["*schema", "./src/server.ts"] }],
    // React acepta manejadores async en onClick
    "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
    // En HTML el valor correcto es "utf-8"
    "unicorn/text-encoding-identifier-case": "off",
  },
  overrides: [
    // TanStack Router redirige lanzando `redirect()`, que no es un Error
    { files: ["src/routes/**"], rules: { "typescript/only-throw-error": "off" } },
  ],
});
