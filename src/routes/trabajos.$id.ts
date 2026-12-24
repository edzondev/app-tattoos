import { createFileRoute } from "@tanstack/react-router";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { work } from "@/db/schema";
import { servePhoto } from "@/features/photos/photos.server";

// La foto de un trabajo nunca cambia: para otra foto se sube otro trabajo
export const Route = createFileRoute("/trabajos/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const found = await db.query.work.findFirst({ where: eq(work.id, Number(params.id)) });
        return found
          ? servePhoto(found.photoKey, "public, max-age=31536000, immutable")
          : new Response(null, { status: 404 });
      },
    },
  },
});
