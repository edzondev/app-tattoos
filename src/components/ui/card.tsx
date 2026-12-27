import type { ComponentProps } from "react";

const TONES = {
  bone: "paper text-ink",
  blue: "bg-blue text-ink",
  orange: "bg-orange text-ink",
  sand: "bg-sand text-ink",
  ink: "border-2 border-edge bg-ink text-bone",
};

export function Card({
  tone = "bone",
  dense = false,
  className = "",
  ...props
}: ComponentProps<"section"> & {
  tone?: keyof typeof TONES;
  // Menos aire, para pantallas donde todo debe caber a la vista
  dense?: boolean;
}) {
  return (
    <section
      className={`rounded-card relative flex min-w-0 flex-col md:rounded-[28px] ${dense ? "gap-2.5 px-4 py-3.5 md:gap-3 md:px-6 md:py-5" : "gap-4 p-[22px] md:p-8"} ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
