import { createRouter } from "@tanstack/react-router";
import { getGlobalStartContext } from "@tanstack/react-start";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    // El desplazamiento suave es para las anclas: una página nueva se abre ya en su sitio
    scrollRestorationBehavior: "instant",
    // Funde una página con la siguiente. En el panel no: ahí se entra muchas veces al día
    defaultViewTransition: {
      types: ({ pathChanged, toLocation }) =>
        pathChanged && !toLocation.pathname.startsWith("/admin") ? ["page"] : false,
    },
    defaultPreload: "intent",
    ssr: { nonce: getGlobalStartContext()?.nonce },
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
