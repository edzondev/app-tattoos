import { createFileRoute } from "@tanstack/react-router";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { request as requestTable } from "@/db/schema";
import { getAdmin } from "@/features/auth/auth.server";
import { servePhoto } from "@/features/photos/photos.server";

// La foto que mandó un cliente. No pasa por `adminFn`, así que revisa la sesión aquí
export const Route = createFileRoute("/admin/fotos/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!(await getAdmin(request.headers))) {
          return new Response(null, { status: 401 });
        }
        const found = await db.query.request.findFirst({
          where: eq(requestTable.id, Number(params.id)),
        });
        return found?.photoKey
          ? servePhoto(found.photoKey, "private, no-store")
          : new Response(null, { status: 404 });
      },
    },
  },
});
