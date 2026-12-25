import { createFileRoute } from "@tanstack/react-router";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { sketch } from "@/db/schema";
import { servePhoto } from "@/features/photos/photos.server";
import { verifyToken } from "@/features/requests/link.server";

// Lo abre quien tiene el enlace privado de esa solicitud: el cliente o el tatuador
export const Route = createFileRoute("/s/$token_/bocetos/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const requestId = await verifyToken(params.token);
        const found =
          requestId !== null &&
          (await db.query.sketch.findFirst({
            where: and(eq(sketch.id, Number(params.id)), eq(sketch.requestId, requestId)),
          }));
        return found && found.photoKey
          ? servePhoto(found.photoKey, "private, no-store")
          : new Response(null, { status: 404 });
      },
    },
  },
});
