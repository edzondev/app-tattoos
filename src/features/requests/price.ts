export const ZONES = ["forearm", "arm", "hand", "leg", "back", "chest"] as const;
export const DETAILS = ["line", "shade", "fill"] as const;

export type Zone = (typeof ZONES)[number];
export type Detail = (typeof DETAILS)[number];

export const MIN_CM = 3;
export const MAX_CM = 25;
// Última posición del deslizador: "más de 25 cm"
export const OVER_MAX_CM = MAX_CM + 1;

export type Quote = { cm: number; detail: Detail; color: boolean };
export const DEFAULT_QUOTE: Quote = { cm: 12, detail: "line", color: false };

export type PriceRange = { min: number; max: number };

// Soles, por tamaño (hasta 8, 15 y 25 cm). Tabla de partida: falta que el tatuador la confirme
const TABLE: Record<Detail, [PriceRange, PriceRange, PriceRange]> = {
  line: [
    { min: 100, max: 150 },
    { min: 180, max: 240 },
    { min: 280, max: 380 },
  ],
  shade: [
    { min: 120, max: 180 },
    { min: 220, max: 320 },
    { min: 360, max: 520 },
  ],
  fill: [
    { min: 180, max: 260 },
    { min: 320, max: 450 },
    { min: 550, max: 800 },
  ],
};
const COLOR_FACTOR = 1.2;

const roundToTen = (soles: number) => Math.round(soles / 10) * 10;

// `null`: demasiado grande para dar un rango sin ver la idea
export function estimatePrice({ cm, detail, color }: Quote): PriceRange | null {
  if (cm > MAX_CM) {
    return null;
  }
  const [small, medium, large] = TABLE[detail];
  const { min, max } = cm <= 8 ? small : cm <= 15 ? medium : large;
  const factor = color ? COLOR_FACTOR : 1;
  return { min: roundToTen(min * factor), max: roundToTen(max * factor) };
}
