import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { useEffect, useRef } from "react";

import { useField } from "@/components/form/context";
import { FieldError } from "@/components/form/fields";

// Fuera del dominio real se usa la clave de prueba de Cloudflare, que siempre aprueba
const siteKey = () =>
  globalThis.location?.hostname === "inkyra.app"
    ? "0x4AAAAAAHAOsci0XcHpP1MR"
    : "1x00000000000000000000AA";

// Comprueba que es una persona sin pedirle nada. Casi nadie llega a ver algo.
// Cada comprobante sirve una vez: al vaciar el campo se pide otro
export function TurnstileField() {
  const { value, setValue } = useField<string>();
  const widget = useRef<TurnstileInstance>(null);

  useEffect(() => {
    if (!value) {
      widget.current?.reset();
    }
  }, [value]);

  return (
    <div>
      <Turnstile
        ref={widget}
        siteKey={siteKey()}
        onSuccess={setValue}
        options={{ appearance: "interaction-only", language: "es" }}
      />
      <FieldError />
    </div>
  );
}
