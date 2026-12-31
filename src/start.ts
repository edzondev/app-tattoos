import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { applySecurityHeaders, nonceCsp } from "@/lib/security-headers";
import { isPublicCacheablePage } from "@/lib/worker-paths";

const PUBLIC_HTML_CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=300";

const securityHeaders = createMiddleware().server(async ({ next }) => {
  const nonce = crypto.randomUUID();
  const result = await next({ context: { nonce } });
  const { headers } = result.response;
  applySecurityHeaders(headers);
  // Vite inyecta scripts propios en desarrollo
  if (import.meta.env.PROD) {
    headers.set("Content-Security-Policy", nonceCsp(nonce));
  }
  return result;
});

// La caché del Worker mira Cache-Control. Lo personal o autenticado nunca se guarda.
const cacheHeaders = createMiddleware().server(async ({ next }) => {
  const result = await next();
  const request = getRequest();
  const { headers } = result.response;
  const cacheable =
    (request.method === "GET" || request.method === "HEAD") &&
    result.response.status === 200 &&
    !headers.has("Set-Cookie") &&
    isPublicCacheablePage(new URL(request.url).pathname);
  if (cacheable) {
    headers.set("Cache-Control", PUBLIC_HTML_CACHE);
  } else if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", "private, no-store");
  }
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [
    securityHeaders,
    cacheHeaders,
    createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === "serverFn" }),
  ],
}));
