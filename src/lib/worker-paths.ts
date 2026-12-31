/** Páginas HTML públicas que el Worker sigue renderizando si no hay un archivo estático. */
const PUBLIC_PAGES = new Set(["/", "/cotizar", "/privacidad", "/libro-de-reclamaciones"]);

/** Cascarones SPA: login y panel. El HTML estático se copia aquí en el build. */
export const STATIC_APP_SHELL_PATHS = [
  "/login",
  "/admin",
  "/admin/agenda",
  "/admin/ajustes",
  "/admin/historial",
  "/admin/reclamos",
  "/admin/trabajos",
] as const;

const WORKER_PREFIXES = ["/admin/", "/s/", "/api/", "/_serverFn/", "/trabajos/", "/bocetos/"];

function normalizePath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

/** True cuando esta petición tiene que llegar a TanStack (API, función de servidor o página conocida). */
export function shouldRunAppWorker(pathname: string) {
  const path = normalizePath(pathname);
  if (PUBLIC_PAGES.has(path) || path === "/login" || path === "/admin") {
    return true;
  }
  return WORKER_PREFIXES.some((prefix) => path.startsWith(prefix) || path === prefix.slice(0, -1));
}

/** HTML público, igual para todo el mundo: se puede guardar en la caché del Worker. */
export function isPublicCacheablePage(pathname: string) {
  return PUBLIC_PAGES.has(normalizePath(pathname)) && normalizePath(pathname) !== "/cotizar";
}
