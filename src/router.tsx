import { MutationCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { getGlobalStartContext } from "@tanstack/react-start";

import { routeTree } from "./routeTree.gen";

function createQueryClient() {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: { staleTime: 10_000 },
      // Sin internet, que falle y avise. De fábrica se queda esperando sin decir nada
      mutations: { networkMode: "always" },
    },
    // Todo lo que se guarda refresca lo que está en pantalla. Ningún botón tiene que acordarse
    mutationCache: new MutationCache({ onSuccess: () => queryClient.invalidateQueries() }),
  });
  return queryClient;
}

export function getRouter() {
  const queryClient = createQueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // El desplazamiento suave es para las anclas: una página nueva se abre ya en su sitio
    scrollRestorationBehavior: "instant",
    // Funde una página con la siguiente. En el panel no: ahí se entra muchas veces al día
    defaultViewTransition: {
      types: ({ pathChanged, toLocation }) =>
        pathChanged && !toLocation.pathname.startsWith("/admin") ? ["page"] : false,
    },
    defaultPreload: "intent",
    // Query decide qué está fresco, no el router
    defaultPreloadStaleTime: 0,
    ssr: { nonce: getGlobalStartContext()?.nonce },
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
