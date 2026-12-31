import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { hashCsp, SECURITY_HEADERS } from "./src/lib/security-headers.ts";
import { STATIC_APP_SHELL_PATHS } from "./src/lib/worker-paths.ts";

const SPA_MASK_PATH = "/login";

function findClientAssetsDir(root: string) {
  const candidates = [
    path.join(root, ".cloudflare/output/v1/workers/default/assets"),
    path.join(root, "dist/client"),
    path.join(root, "dist"),
  ];
  return candidates.find(
    (dir) => existsSync(path.join(dir, "favicon.ico")) || existsSync(path.join(dir, "_headers")),
  );
}

function shellFileFor(route: string) {
  return route === "/admin" ? "admin/index.html" : `${route.slice(1)}.html`;
}

async function writeStaticAppShells(assetsDir: string) {
  const shell = path.join(assetsDir, "_shell.html");
  if (!existsSync(shell)) {
    return;
  }
  for (const route of STATIC_APP_SHELL_PATHS) {
    const dest = path.join(assetsDir, shellFileFor(route));
    await mkdir(path.dirname(dest), { recursive: true });
    await copyFile(shell, dest);
  }
}

function inlineScriptHashes(html: string) {
  const hashes: Array<string> = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(pattern)) {
    const attrs = match[1] ?? "";
    if (/\bsrc\s*=/.test(attrs)) {
      continue;
    }
    hashes.push(
      createHash("sha256")
        .update(match[2] ?? "")
        .digest("base64"),
    );
  }
  return hashes;
}

async function writeStaticHtmlHeaders(assetsDir: string) {
  const lines = [
    "/assets/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "/*",
    ...Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`),
  ];
  const htmlFiles = ["_shell.html", ...STATIC_APP_SHELL_PATHS.map((route) => shellFileFor(route))];
  for (const file of htmlFiles) {
    const full = path.join(assetsDir, file);
    if (!existsSync(full)) {
      continue;
    }
    const html = await readFile(full, "utf8");
    const hashes = inlineScriptHashes(html);
    const route =
      file === "_shell.html"
        ? "/_shell"
        : file === "admin/index.html"
          ? "/admin"
          : `/${file.replace(/\.html$/, "")}`;
    lines.push(
      route,
      "  Cache-Control: private, no-store",
      `  Content-Security-Policy: ${hashCsp(hashes)}`,
    );
  }
  await writeFile(path.join(assetsDir, "_headers"), `${lines.join("\n")}\n`);
}

async function publishStaticAppShells() {
  const assetsDir = findClientAssetsDir(import.meta.dirname);
  if (!assetsDir) {
    throw new Error("No se encontró el directorio de assets para el cascarón SPA");
  }
  await writeStaticAppShells(assetsDir);
  await writeStaticHtmlHeaders(assetsDir);
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // La CSP no permite archivos incrustados como `data:`
  build: { assetsInlineLimit: 0 },
  plugins: [
    // La IA solo existe en remoto. Se activa en la fase 5; así `cf dev` no pide iniciar sesión
    cloudflare({ remoteBindings: false }),
    tanstackStart({
      spa: {
        enabled: true,
        maskPath: SPA_MASK_PATH,
        prerender: {
          outputPath: "/_shell",
          crawlLinks: false,
        },
      },
      prerender: {
        enabled: true,
        crawlLinks: false,
        autoStaticPathsDiscovery: false,
        failOnError: true,
        filter: ({ path: pagePath }) => pagePath === SPA_MASK_PATH,
        onSuccess: async () => {
          await publishStaticAppShells();
        },
      },
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
});
