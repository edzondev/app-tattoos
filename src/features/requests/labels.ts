import type { Fact } from "@/components/ui/facts";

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
  detail: Detail | null;
  color: boolean | null;
};

// Lo que pidió el cliente, para su enlace y para el panel
export const describeRequest = (request: Described): Array<Fact> => {
  const { zone, coverUp, cm, detail, color } = request;
  return [
    ["Zona", ZONE_LABELS[zone]],
    ["Tipo", coverUp && "Cover-up"],
    ["Tamaño", cm !== null && formatSize(cm)],
    ["Detalle", detail && `${DETAIL_LABELS[detail]}, ${color ? "a color" : "solo negro"}`],
    ["Rango", formatEstimate(request)],
  ];
};
