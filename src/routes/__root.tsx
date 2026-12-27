import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Link, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SITE_URL } from "@/lib/site";

import styles from "@/styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#111111" },
      { title: "Inkyra, tatuajes en San Juan de Lurigancho" },
      // La tarjeta que muestra WhatsApp al compartir cualquier enlace
      { property: "og:site_name", content: "Inkyra" },
      { property: "og:locale", content: "es_PE" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/compartir.jpg` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: Document,
  notFoundComponent: () => (
    <Message title="Esta página no existe">
      <Link to="/" className="font-bold underline underline-offset-4">
        Ir al inicio
      </Link>
    </Message>
  ),
  errorComponent: () => (
    <Message title="Algo falló">
      <p>Recarga la página. Si sigue igual, inténtalo en unos minutos.</p>
    </Message>
  ),
});

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-5xl">{title}</h1>
      {children}
    </main>
  );
}
