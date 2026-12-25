import handler from "@tanstack/react-start/server-entry";

import { deleteOldPhotos, deleteOldRecords, sendDailyNotice } from "@/features/daily/daily.server";

export default {
  fetch(request) {
    const url = new URL(request.url);
    // Una sola dirección y siempre cifrada. Google solo acepta volver a https://inkyra.app
    if (url.hostname === "www.inkyra.app" || url.href.startsWith("http://inkyra.app")) {
      url.protocol = "https:";
      url.hostname = "inkyra.app";
      return Response.redirect(url.href, 301);
    }
    return handler.fetch(request);
  },
  // Cada mañana a las 8 en Lima. Si una tarea falla, la otra corre igual
  async scheduled() {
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
