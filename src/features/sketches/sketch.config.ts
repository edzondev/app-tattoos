// Todo lo que se ajusta de los bocetos con IA está aquí. El prompt, en `sketch.ai.server.ts`.
// El tope en dólares vive en Cloudflare, en la política del gateway `inkyra`

export const MODEL = "openai/gpt-image-2.6-sunburst";
export const GATEWAY = "inkyra";

// Un `max` costó USD 0.21 y tardó 1 min 46 s. `high` cuesta cerca de la cuarta parte
export const IMAGE = {
  quality: "high",
  size: "1024x1024",
  background: "opaque",
  output_format: "webp",
} as const;

export const TIMEOUT_MS = 180_000;

export const PER_MONTH = 65;
// Evita que alguien agote el mes en una tarde
export const PER_DAY = 10;
// El primero y una corrección
export const PER_PERSON = 2;
