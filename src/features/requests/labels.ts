import type { Fact } from "@/components/ui/facts";

import { MAX_CM, STYLES } from "./price";
import type { Detail, PriceRange, Style, Zone } from "./price";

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
  realism: "Realismo",
};

export const STYLE_LABELS: Record<Style, string> = { unsure: "No sé", ...DETAIL_LABELS };

// Para quien no conoce las palabras del oficio
export const STYLE_HINTS: Record<Style, string> = {
  unsure: "Que decida el tatuador",
  line: "Solo contornos",
  shade: "Contornos con grises",
  fill: "Mucho negro sólido",
  realism: "Como foto o cuadro",
};

// "Línea: solo contornos"
export const STYLE_OPTIONS = Object.fromEntries(
  STYLES.map((style) => [style, `${STYLE_LABELS[style]}: ${STYLE_HINTS[style].toLowerCase()}`]),
);

// Espacios duros: ni el número ni su unidad quedan solos en otra línea
export const formatSize = (cm: number) =>
  cm > MAX_CM ? `Más de ${MAX_CM}\u00A0cm` : `${cm}\u00A0cm`;

export const formatSoles = (soles: number) => `S/\u00A0${soles}`;

export const formatRange = (range: PriceRange | null) =>
  range ? `${formatSoles(range.min)}–${range.max}` : "Lo vemos";

// Empieza en 1001: un "INK-1" no da confianza
export const formatCode = (id: number) => `INK-${1000 + id}`;

export const firstName = (name: string) => name.split(" ")[0] ?? name;

// Lo que falta pagar el día de la cita
export const formatBalance = ({
  price,
  deposit,
}: {
  price: number | null;
  deposit: number | null;
}) => formatSoles((price ?? 0) - (deposit ?? 0));

type Estimate = { priceMin: number | null; priceMax: number | null };

// El rango que vio el cliente al pedir
export const formatEstimate = ({ priceMin, priceMax }: Estimate) =>
  formatRange(priceMin === null || priceMax === null ? null : { min: priceMin, max: priceMax });

type Described = Estimate & {
  zone: Zone;
  coverUp: boolean;
  cm: number | null;
  detail: Style | null;
  color: boolean | null;
};

// Lo que pidió el cliente, para su enlace y para el panel
export const describeRequest = (request: Described): Array<Fact> => {
  const { zone, coverUp, cm, detail, color } = request;
  return [
    ["Zona", ZONE_LABELS[zone]],
    ["Tipo", coverUp && "Cover-up"],
    ["Tamaño", cm !== null && formatSize(cm)],
    ["Estilo", detail && (detail === "unsure" ? "Por definir" : DETAIL_LABELS[detail])],
    ["Color", color !== null && (color ? "A color" : "Solo negro")],
    ["Rango", formatEstimate(request)],
  ];
};
