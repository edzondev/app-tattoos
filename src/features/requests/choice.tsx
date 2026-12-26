import type { ComponentProps, ReactNode } from "react";

// Opción de un grupo en la que solo se marca una. Es un `radio` real: teclado y lectores incluidos
export function Choice({
  children,
  className = "",
  ...props
}: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label
      className={`press border-ink hover:not-has-checked:bg-sand has-checked:bg-ink has-checked:text-bone has-focus-visible:outline-ink relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-2 bg-[#fffdf7] px-1.5 py-3 text-base leading-tight font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-3 [&_img]:transition-[filter] has-checked:[&_img]:invert ${className}`}
    >
      <input type="radio" className="sr-only" {...props} />
      {children}
    </label>
  );
}
