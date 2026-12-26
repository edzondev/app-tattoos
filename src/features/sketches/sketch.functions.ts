import { createServerFn } from "@tanstack/react-start";
import { getRequestIP } from "@tanstack/react-start/server";

import { sketchSchema } from "@/features/requests/request.schema";
import { isHuman } from "@/features/requests/turnstile.server";

import { countSketchesLeft, createSketch } from "./sketch.server";

// Pública
export const getSketchesLeft = createServerFn().handler(countSketchesLeft);

// Pública. Devuelve la llave del boceto, o `null` si la IA se negó a dibujar esa idea
export const drawSketch = createServerFn({ method: "POST" })
  .validator((form: FormData) => sketchSchema.parse(Object.fromEntries(form)))
  .handler(async ({ data }) => {
    if (!(await isHuman(data["cf-turnstile-response"], getRequestIP()))) {
      throw new Error("Turnstile rechazó el boceto");
    }
    return createSketch(data);
  });
