import type { ReactNode } from "react";

import { formatRange } from "./labels";
import { estimatePrice, MAX_CM } from "./price";
import type { Pricing, Quote } from "./price";

export function describePrice(quote: Quote, pricing: Pricing, coverUp = false) {
  const { cm, detail, color } = quote;
  const range = coverUp ? null : estimatePrice(quote, pricing);
  return {
    label: coverUp ? "Precio" : "Rango estimado",
    price: formatRange(range),
    note: coverUp
      ? "Un cover-up se cotiza viendo tu tatuaje actual."
      : cm > MAX_CM
        ? "Un tatuaje tan grande se cotiza viendo tu idea."
        : "El tatuador te confirma el precio final por WhatsApp.",
    // Cambia con lo que se toca, no con el tamaño: al arrastrar, el precio sigue al dedo sin parpadear
    choice: `${detail}-${color}`,
  };
}

type PriceProps = Omit<ReturnType<typeof describePrice>, "note"> & {
  // El tamaño de la cifra se hereda de aquí
  className: string;
  children?: ReactNode;
};

export function Price({ label, price, choice, className, children }: PriceProps) {
  return (
    <div aria-live="polite" className={className}>
      <p className="text-[17px] leading-normal font-semibold">{label}</p>
      <p key={choice} className="appear font-display leading-[1.1] whitespace-nowrap uppercase">
        {price}
      </p>
      {children && <p className="text-[17px] leading-normal">{children}</p>}
    </div>
  );
}
