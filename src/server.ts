import { applySecurityHeaders } from "@/lib/security-headers";
import { shouldRunAppWorker } from "@/lib/worker-paths";

function notFound() {
  const headers = new Headers({
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, max-age=60",
  });
  applySecurityHeaders(headers);
  return new Response("Not Found", { status: 404, headers });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // Una sola dirección y siempre cifrada. Google solo acepta volver a https://inkyra.app
    if (url.hostname === "www.inkyra.app" || url.href.startsWith("http://inkyra.app")) {
      url.protocol = "https:";
      url.hostname = "inkyra.app";
      return new Response(null, {
        status: 301,
        headers: {
          Location: url.href,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }
    // Escaneos y rutas inventadas: texto corto, sin montar el 404 de TanStack
    if (!shouldRunAppWorker(url.pathname)) {
      return notFound();
    }
    const { default: handler } = await import("@tanstack/react-start/server-entry");
    return handler.fetch(request);
  },
  // Cada mañana a las 8 en Lima. Si una tarea falla, la otra corre igual
  async scheduled() {
    const { deleteOldPhotos, deleteOldRecords, sendDailyNotice } =
      await import("@/features/daily/daily.server");
    const results = await Promise.allSettled([
      deleteOldPhotos(),
      deleteOldRecords(),
      sendDailyNotice(),
    ]);
    for (const result of results) {
      if (result.status === "rejected") {
        console.error({ message: "tarea diaria fallida", error: String(result.reason) });
      }
    }
  },
} satisfies ExportedHandler<Env>;
