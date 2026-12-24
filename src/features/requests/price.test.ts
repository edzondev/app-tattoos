import { describe, expect, it } from "vitest";

import { estimatePrice } from "./price";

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
  ] as const)("%i cm, %s, color %s: S/ %i a %i", (cm, detail, color, min, max) => {
    expect(estimatePrice({ cm, detail, color })).toEqual({ min, max });
  });

  it("no da rango por encima de 25 cm", () => {
    expect(estimatePrice({ cm: 26, detail: "line", color: false })).toBeNull();
  });
});
