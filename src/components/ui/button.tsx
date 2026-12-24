import type { ComponentProps } from "react";

export function Button({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={`border-ink bg-ink text-bone inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-full border-2 px-6 leading-tight font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none ${className}`}
      {...props}
    />
  );
}
