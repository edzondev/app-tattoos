import type { ReactNode } from "react";

export function Alert({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      role="alert"
      className="appear border-error bg-error-soft text-ink rounded-[18px] border-2 px-4 py-3.5"
    >
      <strong className="block">{title}</strong>
      {children}
    </div>
  );
}
