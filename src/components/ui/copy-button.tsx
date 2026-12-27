import { useState } from "react";

import { Button } from "./button";

// Copia un texto y lo confirma en el mismo botón
export function CopyButton({
  text,
  label,
  copiedLabel,
  kind = "line",
  className,
}: {
  text: string;
  label: string;
  copiedLabel: string;
  kind?: "line" | "solid";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      kind={kind}
      className={className}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }}
    >
      <span aria-live="polite">
        <span key={String(copied)} className="appear block">
          {copied ? copiedLabel : label}
        </span>
      </span>
    </Button>
  );
}
