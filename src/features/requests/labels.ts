import type { IconName } from "@/components/ui/icon";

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

export const ZONE_ICONS: Record<Zone, IconName> = {
  forearm: "forearm",
  arm: "arm",
  hand: "hand",
  leg: "leg",
  back: "back",
  chest: "chest",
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

type Described = {
  zone: Zone;
  coverUp: boolean;
  cm: number | null;
  detail: Detail | null;
  color: boolean | null;
  priceMin: number | null;
  priceMax: number | null;
};

// Lo que pidió el cliente, en pares etiqueta y valor, para su enlace y para el panel
export function describeRequest(request: Described): Array<[string, string]> {
  const { zone, coverUp, cm, detail, color, priceMin, priceMax } = request;
  const range = priceMin !== null && priceMax !== null ? { min: priceMin, max: priceMax } : null;
  return [
    ["Zona", ZONE_LABELS[zone]],
    ...(coverUp ? [["Tipo", "Cover-up"] satisfies [string, string]] : []),
    ...(cm === null ? [] : [["Tamaño", formatSize(cm)] satisfies [string, string]]),
    ...(detail
      ? [
          ["Detalle", `${DETAIL_LABELS[detail]}, ${color ? "a color" : "solo negro"}`] satisfies [
            string,
            string,
          ],
        ]
      : []),
    ["Rango", formatRange(range)],
  ];
}
