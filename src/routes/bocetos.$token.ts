import { createFileRoute } from "@tanstack/react-router";

import { serveSketch } from "@/features/sketches/sketch.server";

export const Route = createFileRoute("/bocetos/$token")({
  server: { handlers: { GET: ({ params }) => serveSketch(params.token) } },
});
