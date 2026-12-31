import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    tanstackStart(),
    cloudflareTest(async () => ({
      config: true,
      // Las pruebas no gastan IA ni tocan la cuenta real
      remoteBindings: false,
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations("./migrations"),
          ADMIN_EMAILS: "papa@example.com, otro@example.com",
          BETTER_AUTH_SECRET: "clave-solo-para-pruebas-de-32-caracteres",
          LINK_SECRET: "otra-clave-solo-para-pruebas",
          TURNSTILE_SECRET_KEY: "test",
          GOOGLE_CLIENT_ID: "test",
          GOOGLE_CLIENT_SECRET: "test",
          VAPID_PUBLIC_KEY:
            "BGuBzJBXONWgPZu5RN911zCpcj2UHywYEvtLeSck7MEyfORvYMfh6LEC4MW0-TmtAmNKdqa3kMIetX1v288QHOk",
          VAPID_PRIVATE_KEY: "DBUL7BQETXmMrgAj7kU7SttH-anXIycCfmF0r89IkxE",
        },
      },
    })),
  ],
  test: {
    // Start registra sus funciones al compilar; con módulos en caché no las reconoce
    fsModuleCache: false,
    // Por eso la primera prueba de cada archivo compila la app entera y tarda más
    testTimeout: 20_000,
    setupFiles: ["./test/setup.ts"],
    // Start lo define en `cf dev` y `cf build`, pero no en Vitest
    env: { TSS_SERVER_FN_BASE: "/_serverFn/" },
  },
});
