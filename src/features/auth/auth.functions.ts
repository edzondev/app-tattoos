import { queryOptions } from "@tanstack/react-query";
import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseStatus } from "@tanstack/react-start/server";

import { getAdmin } from "./auth.server";

const requireAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const admin = await getAdmin(getRequestHeaders());
  if (!admin) {
    setResponseStatus(401);
    throw new Error("Unauthorized");
  }
  return next({ context: { admin } });
});

// Toda función del panel nace de aquí. Nunca uses createServerFn directo para datos privados
export const adminFn = createServerFn().middleware([requireAdmin]);

// Solo para decidir la navegación. No protege datos
export const getAdminName = createServerFn().handler(async () => {
  const admin = await getAdmin(getRequestHeaders());
  return admin?.name ?? null;
});

// Vive mientras el panel esté abierto: preguntar en cada pantalla frena la navegación
export const adminNameQuery = queryOptions({
  queryKey: ["admin-name"],
  queryFn: () => getAdminName(),
  staleTime: 60_000,
  gcTime: Infinity,
});
