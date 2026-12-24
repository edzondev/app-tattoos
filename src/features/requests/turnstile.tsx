import { useEffect, useRef } from "react";

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
// Fuera del dominio real se usa la clave de prueba de Cloudflare, que siempre aprueba
const siteKey = () =>
  location.hostname === "inkyra.app" ? "0x4AAAAAAHAOsci0XcHpP1MR" : "1x00000000000000000000AA";

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: { sitekey: string; appearance: "interaction-only"; language: string },
  ) => string | undefined;
  remove: (id: string) => void;
  reset: () => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

// Cada comprobante sirve una vez: tras un envío fallido hace falta otro
export const resetTurnstile = () => window.turnstile?.reset();

// Añade al formulario el campo oculto `cf-turnstile-response`. Casi nadie llega a ver algo
export function Turnstile() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id: string | undefined;
    const render = () => {
      if (container.current) {
        id = window.turnstile?.render(container.current, {
          sitekey: siteKey(),
          appearance: "interaction-only",
          language: "es",
        });
      }
    };

    if (window.turnstile) {
      render();
    } else {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.addEventListener("load", render);
      document.head.insertAdjacentElement("beforeend", script);
    }
    return () => {
      if (id) {
        window.turnstile?.remove(id);
      }
    };
  }, []);

  return <div ref={container} />;
}
