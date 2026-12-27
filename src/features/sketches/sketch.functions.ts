import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import { sketchSchema } from "@/features/requests/request.schema";
import { assertHuman } from "@/features/turnstile/turnstile.server";

import { countSketchesLeft, createSketch } from "./sketch.server";

// Pública
export const getSketchesLeft = createServerFn().handler(countSketchesLeft);

export const sketchesLeftQuery = queryOptions({
  queryKey: ["sketches-left"],
  queryFn: () => getSketchesLeft(),
});

// Pública. Devuelve la llave del boceto, o `null` si la IA se negó a dibujar esa idea
export const drawSketch = createServerFn({ method: "POST" })
  .validator(sketchSchema)
  .handler(async ({ data: { turnstile, ...idea } }) => {
    await assertHuman(turnstile);
    return createSketch(idea);
  });
