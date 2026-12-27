import { expect, it } from "vitest";

import { workSchema } from "./work.schema";

it.each([
  ["realism", true],
  // "No sé" es del cliente: el tatuador sí sabe qué hizo
  ["unsure", false],
])("un trabajo con estilo %s: %s", (detail, valid) => {
  expect(workSchema.shape.detail.safeParse(detail).success).toBe(valid);
});

it.each([
  [Number.NaN, null],
  [null, null],
  [380, 380],
])("un trabajo con precio %s guarda %s", (price, saved) => {
  expect(workSchema.shape.price.parse(price)).toBe(saved);
});

it("un trabajo no cuesta cero", () => {
  expect(workSchema.shape.price.safeParse(0).success).toBe(false);
});
