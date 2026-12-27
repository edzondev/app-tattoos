import type { ReactNode } from "react";

export function Alert({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      role="alert"
      className="appear border-error bg-error-soft text-ink rounded-inner border-2 px-4 py-3.5"
    >
      <strong className="block">{title}</strong>
      {children}
    </div>
  );
}

export const SaveFailure = ({ hint = "Intenta otra vez." }: { hint?: string }) => (
  <Alert title="No se guardó">Revisa tu internet. {hint}</Alert>
);
