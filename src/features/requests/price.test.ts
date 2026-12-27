import { describe, expect, it } from "vitest";

import { DEFAULT_PRICING, estimatePrice, suggestDeposit } from "./price";

describe("estimatePrice", () => {
  it.each([
    [3, "line", false, 100, 150],
    [8, "line", false, 100, 150],
    [9, "line", false, 180, 240],
    [15, "shade", false, 220, 320],
    [16, "shade", false, 360, 520],
    [25, "fill", false, 550, 800],
    // Con color sube 20 % y se redondea a 10
    [12, "line", true, 220, 290],
    [25, "fill", true, 660, 960],
    [12, "realism", false, 320, 450],
    // Sin estilo elegido: del más barato al más caro
    [8, "unsure", false, 100, 260],
    [12, "unsure", false, 180, 450],
    [12, "unsure", true, 220, 540],
  ] as const)("%i cm, %s, color %s: S/ %i a %i", (cm, detail, color, min, max) => {
    expect(estimatePrice({ cm, detail, color }, DEFAULT_PRICING)).toEqual({ min, max });
  });

  it.each(["line", "unsure"] as const)("no da rango por encima de 25 cm: %s", (detail) => {
    expect(estimatePrice({ cm: 26, detail, color: false }, DEFAULT_PRICING)).toBeNull();
  });
});

describe("suggestDeposit", () => {
  it.each([
    [220, 66],
    // Nunca menos del mínimo, ni más que el precio
    [100, 50],
    [40, 40],
  ])("de S/ %i sugiere S/ %i", (price, deposit) => {
    expect(suggestDeposit(price, { depositPercent: 30, depositMin: 50 })).toBe(deposit);
  });
});
