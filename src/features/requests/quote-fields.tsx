import lineRose from "@/assets/rosa-linea.webp";
import realismRose from "@/assets/rosa-realismo.webp";
import fillRose from "@/assets/rosa-relleno.webp";
import shadeRose from "@/assets/rosa-sombra.webp";

import { Choice } from "./choice";
import { formatSize, STYLE_HINTS, STYLE_LABELS } from "./labels";
import { MIN_CM, OVER_MAX_CM, STYLES } from "./price";
import type { Quote, Style } from "./price";

type FieldProps = {
  quote: Quote;
  onChange: (quote: Quote) => void;
  // En el formulario, donde todo debe caber a la vista
  compact?: boolean;
};

export const ROSES: Record<Style, string> = {
  // Alguna hay que mostrar: la de en medio
  unsure: shadeRose,
  line: lineRose,
  shade: shadeRose,
  fill: fillRose,
  realism: realismRose,
};

// El dibujo está a escala: 40 × 26 cm, junto a un celular de 15 cm
const WIDTH_CM = 40;
const HEIGHT_CM = 26;
const x = (cm: number) => `${(cm / WIDTH_CM) * 100}%`;
const y = (cm: number) => `${(cm / HEIGHT_CM) * 100}%`;

export function SizeField({ quote, onChange, compact = false }: FieldProps) {
  const { cm, detail } = quote;
  return (
    // En compacto y pantalla ancha, la medida y el deslizador pasan a la derecha del dibujo
    <div
      className={`grid grow grid-cols-[minmax(0,1fr)_auto] content-between gap-x-4 gap-y-4 ${compact ? "xl:grid-cols-[minmax(0,1fr)_150px] xl:gap-y-1" : ""}`}
    >
      <h2 className={`heading ${compact ? "xl:col-span-2 xl:text-[26px]" : ""}`}>
        ¿De qué tamaño?
      </h2>
      <output
        className={`heading ${compact ? "xl:col-start-2 xl:row-start-2 xl:self-end xl:text-[40px]" : ""}`}
      >
        {formatSize(cm)}
      </output>
      <div
        aria-hidden="true"
        className={`border-ink relative col-span-2 border-b-3 bg-[linear-gradient(to_right,rgb(17_17_17/.13)_1.5px,transparent_1.5px),linear-gradient(to_top,rgb(17_17_17/.13)_1.5px,transparent_1.5px)] bg-left-bottom ${compact ? "xl:col-span-1 xl:row-span-3 xl:row-start-2 xl:self-end" : ""}`}
        style={{
          aspectRatio: `${WIDTH_CM} / ${HEIGHT_CM}`,
          backgroundSize: `${x(5)} ${y(5)}`,
        }}
      >
        <div
          className="bg-ink text-bone absolute bottom-0 flex items-center justify-center rounded-[9%/4.5%] text-center text-sm leading-tight font-semibold"
          style={{ left: x(1), width: x(7.4), height: y(15) }}
        >
          <span className={compact ? "xl:hidden" : undefined}>
            Celular
            <br />
            15 cm
          </span>
        </div>
        {/* Las rosas calzan una sobre otra: al cambiar el estilo, el dibujo se va entintando */}
        {STYLES.map((option) => (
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
      {compact && (
        <p aria-hidden="true" className="text-small leading-snug max-xl:hidden xl:col-start-2">
          junto a un celular de 15&nbsp;cm
        </p>
      )}
      <input
        type="range"
        name="cm"
        aria-label="Tamaño en centímetros"
        aria-valuetext={formatSize(cm)}
        min={MIN_CM}
        max={OVER_MAX_CM}
        value={cm}
        onChange={(event) => onChange({ ...quote, cm: event.target.valueAsNumber })}
        className={`size-slider col-span-2 ${compact ? "xl:col-span-1 xl:col-start-2" : ""}`}
      />
    </div>
  );
}

// Solo en la portada. En el formulario es una lista: ahí todo debe caber a la vista
export function StyleField({ quote, onChange }: Omit<FieldProps, "compact">) {
  return (
    <fieldset>
      <legend className="heading mb-3">¿Qué estilo?</legend>
      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        {STYLES.map((style) => (
          <Choice
            key={style}
            name="detail"
            checked={quote.detail === style}
            onChange={() => onChange({ ...quote, detail: style })}
            className={`text-center ${style === "unsure" ? "col-span-full" : "justify-start"}`}
          >
            {style !== "unsure" && (
              <img src={ROSES[style]} alt="" width={480} height={480} className="w-20 max-w-full" />
            )}
            <span>
              {STYLE_LABELS[style]}
              <span className="text-small block font-normal">{STYLE_HINTS[style]}</span>
            </span>
          </Choice>
        ))}
      </div>
    </fieldset>
  );
}

export function ColorField({ quote, onChange, compact = false }: FieldProps) {
  return (
    <fieldset>
      <legend className={compact ? "sr-only" : "heading mb-3"}>¿Con color?</legend>
      <div className="grid grid-cols-2 gap-2.5">
        {[false, true].map((color) => (
          <Choice
            key={String(color)}
            name="color"
            checked={quote.color === color}
            onChange={() => onChange({ ...quote, color })}
            className={compact ? "min-h-11 max-md:py-1" : "min-h-14"}
          >
            {color ? "A color" : "Solo negro"}
          </Choice>
        ))}
      </div>
    </fieldset>
  );
}
