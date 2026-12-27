import { expect, it } from "vitest";

import { workSchema } from "./work.schema";

it.each([
  ["realism", true],
  // "No sé" es del cliente: el tatuador sí sabe qué hizo
  ["unsure", false],
])("un trabajo con estilo %s: %s", (detail, valid) => {
  expect(workSchema.shape.detail.safeParse(detail).success).toBe(valid);
});
