import { createLink } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

// Cerdas de una pincelada. Generadas una vez, no se editan a mano
const BRISTLES =
  "M18.2 4.7C101 4.8 201 4.7 277.6 4.1M22.2 7.8C106 8.2 202 8.9 272.2 7.4M17.1 10.6C94 10.9 211 11.3 279.3 10.2M20.6 13.5C99 13.0 202 13.0 276.7 13.1M17.0 17.3C101 15.7 202 17.6 283.5 17.3M15.3 19.3C106 18.9 214 19.7 280.2 19.1M14.3 23.2C103 21.8 207 21.8 284.7 23.4M7.5 26.1C99 24.4 205 25.8 282.9 26.3M7.3 28.9C98 27.7 212 28.6 284.5 29.1M7.0 31.0C92 29.8 216 31.1 285.7 30.9M10.2 33.9C90 32.7 214 33.8 282.2 33.9M8.5 37.4C91 36.2 207 37.0 284.2 37.6M17.5 40.7C104 39.1 209 38.8 282.9 41.1M10.7 43.4C102 41.4 210 41.6 286.0 43.8M13.6 45.6C105 44.3 202 44.8 278.4 45.8M14.8 49.2C96 47.0 219 46.9 277.8 49.6M21.9 51.5C97 50.0 218 50.2 275.6 51.8M25.6 54.3C91 52.6 212 52.8 278.6 54.6M23.4 57.0C96 55.3 220 55.8 271.7 57.2";

const TONES = {
  orange: { text: "text-ink", stroke: "text-orange" },
  ink: { text: "text-bone", stroke: "text-ink" },
};
type Tone = keyof typeof TONES;

const buttonClass = (tone: Tone, className: string) =>
  `press group font-display ${TONES[tone].text} relative inline-flex min-h-[68px] cursor-pointer items-center justify-center px-11 pt-1.5 pb-2 text-center text-2xl leading-tight uppercase motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 disabled:cursor-wait ${className}`;

function Stroke({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 300 62"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute ${className}`}
    >
      <path
        d={BRISTLES}
        fill="none"
        stroke="currentColor"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Botón de la acción principal. Uno por pantalla
export function BrushButton({ children, className = "", ...props }: ComponentProps<"button">) {
  return (
    <button type="button" className={buttonClass("orange", className)} {...props}>
      <Stroke
        className={`${TONES.orange.stroke} group-disabled:animate-working inset-0 size-full motion-reduce:group-disabled:animate-none motion-reduce:group-disabled:opacity-70`}
      />
      <span className="relative">{children}</span>
    </button>
  );
}

// Lleva a otro sitio
export function BrushAnchor({
  children,
  tone = "orange",
  className = "",
  ...props
}: ComponentProps<"a"> & { tone?: Tone }) {
  return (
    <a className={buttonClass(tone, className)} {...props}>
      <Stroke className={`${TONES[tone].stroke} inset-0 size-full`} />
      <span className="relative">{children}</span>
    </a>
  );
}

// La misma pincelada cuando lleva a otra página
export const BrushLink = createLink(BrushAnchor);

// Palabras de un titular resaltadas con la pincelada, que se pinta al llegar. El texto ya se lee antes
export function Marked({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <Stroke className="text-orange animate-paint top-[0.03em] -left-[0.16em] h-[1em] w-[calc(100%+0.36em)] [animation-delay:250ms]" />
      <span className="relative">{children}</span>
    </span>
  );
}
