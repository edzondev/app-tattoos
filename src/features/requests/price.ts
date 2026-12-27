export const ZONES = ["forearm", "arm", "hand", "leg", "back", "chest"] as const;
export const DETAILS = ["line", "shade", "fill", "realism"] as const;
// Lo que puede elegir el cliente. Con "unsure" decide el tatuador al cotizar
export const STYLES = ["unsure", ...DETAILS] as const;

export type Zone = (typeof ZONES)[number];
export type Detail = (typeof DETAILS)[number];
export type Style = (typeof STYLES)[number];

export const MIN_CM = 3;
export const MAX_CM = 25;
// Última posición del deslizador: "más de 25 cm"
export const OVER_MAX_CM = MAX_CM + 1;

export type Quote = { cm: number; detail: Style; color: boolean };
export const DEFAULT_QUOTE: Quote = { cm: 12, detail: "unsure", color: false };

export type PriceRange = { min: number; max: number };

export const SIZE_LIMITS = [8, 15, MAX_CM] as const;

export type Pricing = {
  // Soles, por tamaño: hasta 8, 15 y 25 cm
  table: Record<Detail, [PriceRange, PriceRange, PriceRange]>;
  colorPercent: number;
};

// Tabla de partida. La que vale es la que el tatuador guarda en Ajustes
export const DEFAULT_PRICING: Pricing = {
  table: {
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
    realism: [
      { min: 180, max: 260 },
      { min: 320, max: 450 },
      { min: 550, max: 800 },
    ],
  },
  colorPercent: 20,
};

const roundToTen = (soles: number) => Math.round(soles / 10) * 10;

// `null`: demasiado grande para dar un rango sin ver la idea
export function estimatePrice({ cm, detail, color }: Quote, pricing: Pricing): PriceRange | null {
  if (cm > MAX_CM) {
    return null;
  }
  const size = cm <= SIZE_LIMITS[0] ? 0 : cm <= SIZE_LIMITS[1] ? 1 : 2;
  // Sin estilo elegido, el rango va del más barato al más caro
  const ranges = (detail === "unsure" ? DETAILS : [detail]).map((key) => pricing.table[key][size]);
  const min = Math.min(...ranges.map((range) => range.min));
  const max = Math.max(...ranges.map((range) => range.max));
  const factor = color ? 1 + pricing.colorPercent / 100 : 1;
  return { min: roundToTen(min * factor), max: roundToTen(max * factor) };
}

export type DepositRules = { depositPercent: number; depositMin: number };

export const suggestDeposit = (price: number, { depositPercent, depositMin }: DepositRules) =>
  Math.min(price, Math.max(depositMin, Math.round((price * depositPercent) / 100)));
