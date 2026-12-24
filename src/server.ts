import handler from "@tanstack/react-start/server-entry";

export default {
  fetch(request) {
    const url = new URL(request.url);
    // Una sola dirección: Google solo acepta volver a inkyra.app
    if (url.hostname === "www.inkyra.app") {
      url.hostname = "inkyra.app";
      return Response.redirect(url.href, 301);
    }
    return handler.fetch(request);
  },
} satisfies ExportedHandler<Env>;
