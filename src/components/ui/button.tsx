import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";

const KINDS = {
  solid: "border-ink bg-ink text-bone",
  // Toma el color del texto de la tarjeta en la que está
  line: "border-current",
  orange: "border-orange bg-orange text-ink",
};
type Kind = keyof typeof KINDS;

const buttonClass = (kind: Kind, className: string) =>
  `press ${KINDS[kind]} inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-full border-2 px-6 text-center leading-tight font-bold motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 disabled:cursor-wait disabled:opacity-70 ${className}`;

export function Button({
  kind = "solid",
  className = "",
  ...props
}: ComponentProps<"button"> & { kind?: Kind }) {
  return <button type="button" className={buttonClass(kind, className)} {...props} />;
}

export function ButtonAnchor({
  kind = "solid",
  className = "",
  children,
  ...props
}: ComponentProps<"a"> & { kind?: Kind }) {
  return (
    <a className={buttonClass(kind, className)} {...props}>
      {children}
    </a>
  );
}

// El mismo botón cuando lleva a otra página del sitio
export const ButtonLink = createLink(ButtonAnchor);
