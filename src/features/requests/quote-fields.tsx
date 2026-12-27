import lineRose from "@/assets/rosa-linea.webp";
import fillRose from "@/assets/rosa-relleno.webp";
import shadeRose from "@/assets/rosa-sombra.webp";

import { Choice } from "./choice";
import { DETAIL_LABELS, formatSize } from "./labels";
import { DETAILS, MIN_CM, OVER_MAX_CM } from "./price";
import type { Detail, Quote } from "./price";

type FieldProps = { quote: Quote; onChange: (quote: Quote) => void };

const ROSES: Record<Detail, string> = { line: lineRose, shade: shadeRose, fill: fillRose };

// El dibujo está a escala: 40 × 26 cm, junto a un celular de 15 cm
const WIDTH_CM = 40;
const HEIGHT_CM = 26;
const x = (cm: number) => `${(cm / WIDTH_CM) * 100}%`;
const y = (cm: number) => `${(cm / HEIGHT_CM) * 100}%`;

export function SizeField({ quote, onChange }: FieldProps) {
  const { cm, detail } = quote;
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="heading">¿De qué tamaño?</h2>
        <output className="heading text-right">{formatSize(cm)}</output>
      </div>
      <div
        aria-hidden="true"
        className="border-ink relative w-full border-b-3 bg-[linear-gradient(to_right,rgb(17_17_17/.13)_1.5px,transparent_1.5px),linear-gradient(to_top,rgb(17_17_17/.13)_1.5px,transparent_1.5px)] bg-left-bottom"
        style={{
          aspectRatio: `${WIDTH_CM} / ${HEIGHT_CM}`,
          backgroundSize: `${x(5)} ${y(5)}`,
        }}
      >
        <div
          className="bg-ink text-bone absolute bottom-0 flex items-center justify-center rounded-[9%/4.5%] text-center text-sm leading-tight font-semibold"
          style={{ left: x(1), width: x(7.4), height: y(15) }}
        >
          Celular
          <br />
          15 cm
        </div>
        {/* Las tres rosas calzan una sobre otra: al cambiar el detalle, el dibujo se va entintando */}
        {DETAILS.map((option) => (
          <img
            key={option}
            src={ROSES[option]}
            alt=""
            className={`absolute bottom-0 transition-opacity duration-300 ${option === detail ? "" : "opacity-0"}`}
            style={{ left: x(11.5), width: x(cm) }}
          />
        ))}
        <div
          className="border-ink absolute bottom-0 border-3 border-b-0 border-l-0"
          style={{ left: x(12 + cm), width: x(1.2), height: y(cm) }}
        />
      </div>
      <input
        type="range"
        name="cm"
        aria-label="Tamaño en centímetros"
        aria-valuetext={formatSize(cm)}
        min={MIN_CM}
        max={OVER_MAX_CM}
        value={cm}
        onChange={(event) => onChange({ ...quote, cm: event.target.valueAsNumber })}
        className="size-slider"
      />
    </>
  );
}

export function DetailField({ quote, onChange }: FieldProps) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="heading mb-3">¿Cuánto detalle?</legend>
      <div className="grid grid-cols-3 gap-2.5">
        {DETAILS.map((detail) => (
          <Choice
            key={detail}
            name="detail"
            checked={quote.detail === detail}
            onChange={() => onChange({ ...quote, detail })}
          >
            <img src={ROSES[detail]} alt="" width={480} height={480} className="w-24 max-w-full" />
            {DETAIL_LABELS[detail]}
          </Choice>
        ))}
      </div>
    </fieldset>
  );
}

export function ColorField({ quote, onChange }: FieldProps) {
  return (
    <fieldset>
      <legend className="heading mb-3">¿Con color?</legend>
      <div className="grid grid-cols-2 gap-2.5">
        {[false, true].map((color) => (
          <Choice
            key={String(color)}
            name="color"
            checked={quote.color === color}
            onChange={() => onChange({ ...quote, color })}
            className="min-h-14"
          >
            {color ? "A color" : "Solo negro"}
          </Choice>
        ))}
      </div>
    </fieldset>
  );
}
