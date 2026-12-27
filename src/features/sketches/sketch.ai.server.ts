import { env } from "cloudflare:workers";
import * as z from "zod/mini";

import type { Style } from "@/features/requests/price";
import type { SketchInput } from "@/features/requests/request.schema";

import { GATEWAY, IMAGE, MODEL, TIMEOUT_MS } from "./sketch.config";

export type Idea = Omit<SketchInput, "turnstile">;

const TECHNIQUES: Record<Style, string> = {
  unsure: "the one that suits the idea best",
  line: "fine, confident linework with open skin and no shading",
  shade: "linework with smooth, layered shading",
  fill: "dense shading and solid blacks with strong contrast",
  realism: "tattoo realism, as described above",
};

// La idea va tal como la escribió la persona: el modelo entiende español.
// El estilo elegido fija el precio, así que solo decide la técnica cuando la idea no la dice
export const describeSketch = ({ idea, quote: { cm, detail, color } }: Idea) =>
  `Create the finished design of a custom tattoo, at the level of a master tattoo artist.

CLIENT'S IDEA, in Spanish:
"""
${idea}
"""

HOW TO READ IT
- The idea outranks everything else in this brief. Draw every subject, pose, mood and style it names.
- If it refers to a known painting, sculpture, myth, deity, saint or historical figure, work out which one, counting titles in Spanish, and depict that one faithfully: its iconic composition, pose, gaze, anatomy, wings or attributes, and lighting. Someone who knows the original must recognize it at first sight. Never swap it for a generic version.
- If it, or the technique below, asks for realism ("realista", "realismo", "retrato"), make it tattoo realism: lifelike anatomy and texture, continuous tones from deep black to bare paper, soft edges, light that models the form. No outlines, no engraving or hatching, no comic or flash look.
- If it asks for words, copy the spelling exactly.
- Do not add objects, symbols or text it does not mention.

RENDERING
- Technique, unless the idea already sets a style: ${TECHNIQUES[detail]}.
- Ink: ${color ? "full color" : "black and grey only"}.
- It will be about ${cm} cm on skin. Choose a level of detail that still reads at that size.

PRESENTATION
One complete, centered design with clear margins on plain cream paper. Nothing cropped. No skin, body part or mockup, no frame, caption or signature.`;

const outputSchema = z.object({ result: z.object({ image: z.url() }) });

export async function draw(idea: Idea) {
  const output = await env.AI.run(
    MODEL,
    { prompt: describeSketch(idea), ...IMAGE },
    { gateway: { id: GATEWAY }, signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const image = await fetch(outputSchema.parse(output).result.image);
  if (!image.ok) {
    throw new Error(`La imagen respondió ${image.status}`);
  }
  return image.blob();
}

// Lo único que cambia entre un pedido y otro es la idea. Por eso 7003, "User Input Error",
// también significa que la rechazaron: Cloudflare no siempre entrega el motivo
export const isRefusal = (message: string) =>
  /moderation|safety|flagged|policy_violation|\b7003\b/i.test(message);
