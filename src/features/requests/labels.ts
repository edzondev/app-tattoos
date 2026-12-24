import { MAX_CM } from "./price";
import type { Detail, PriceRange, Zone } from "./price";

export const ZONE_LABELS: Record<Zone, string> = {
  forearm: "Antebrazo",
  arm: "Brazo",
  hand: "Mano",
  leg: "Pierna",
  back: "Espalda",
  chest: "Pecho",
};

export const DETAIL_LABELS: Record<Detail, string> = {
  line: "Línea",
  shade: "Sombra",
  fill: "Relleno",
};

// Espacios duros: ni el número ni su unidad quedan solos en otra línea
export const formatSize = (cm: number) =>
  cm > MAX_CM ? `Más de ${MAX_CM}\u00A0cm` : `${cm}\u00A0cm`;

export const formatRange = (range: PriceRange | null) =>
  range ? `S/\u00A0${range.min}–${range.max}` : "Lo vemos";

// Empieza en 1001: un "INK-1" no da confianza
export const formatCode = (id: number) => `INK-${1000 + id}`;
