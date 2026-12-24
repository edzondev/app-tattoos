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
  className = "",
  ...props
}: ComponentProps<"section"> & { tone?: keyof typeof TONES }) {
  return (
    <section
      className={`rounded-card relative flex min-w-0 flex-col gap-4 p-[22px] md:rounded-[28px] md:p-8 ${TONES[tone]} ${className}`}
      {...props}
    />
  );
}
