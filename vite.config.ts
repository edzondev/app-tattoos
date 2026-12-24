import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // La CSP no permite archivos incrustados como `data:`
  build: { assetsInlineLimit: 0 },
  plugins: [
    // La IA solo existe en remoto. Se activa en la fase 5; así `cf dev` no pide iniciar sesión
    cloudflare({ remoteBindings: false }),
    tanstackStart(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
});
