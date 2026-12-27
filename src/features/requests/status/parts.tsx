import type { ReactNode } from "react";

import { ButtonAnchor } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon";
import { SketchLink } from "@/features/sketches/sketch-image";
import { whatsappUrl } from "@/lib/whatsapp";

import { describeRequest, formatCode } from "../labels";
import type { ClientRequest } from "../request.server";

// Lo que comparten los estados de la página privada del cliente

// Lo nuevo sale arriba y el botón está abajo: sin esto, quien lo tocó no ve qué cambió
export const showNews = () => scrollTo({ top: 0 });

const STEPS = ["Enviada", "Cotizada", "Adelanto", "Cita"];

export function Track({ step }: { step: number }) {
  return (
    <ol className="text-small grid grid-cols-4 gap-1.5">
      {STEPS.map((label, index) => (
        <li
          key={label}
          aria-current={index === step ? "step" : undefined}
          className={`flex flex-col gap-2 ${index <= step ? "font-bold" : ""}`}
        >
          <span
            className={`border-ink h-3 overflow-hidden rounded-full border-2 ${index < step ? "bg-ink" : ""}`}
          >
            {/* El paso recién alcanzado se llena al abrir la página */}
            {index === step && (
              <span className="bg-ink animate-paint block h-full [animation-delay:250ms]" />
            )}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}

export function StudioWhatsapp({
  request: { id, studioWhatsapp },
  text,
  kind = "solid",
  className = "",
  children = "Escribir por WhatsApp",
}: {
  request: ClientRequest;
  text: string;
  kind?: "solid" | "line";
  className?: string;
  children?: ReactNode;
}) {
  return (
    studioWhatsapp && (
      <ButtonAnchor
        kind={kind}
        href={whatsappUrl(studioWhatsapp, `Hola, soy del código ${formatCode(id)}. ${text}`)}
        className={`min-h-14 ${className}`}
      >
        {children}
      </ButtonAnchor>
    )
  );
}

export function Sent({ request }: { request: ClientRequest }) {
  return (
    <Card>
      <h2 className="heading">Lo que nos mandaste</h2>
      {request.sketch && (
        <>
          <SketchLink token={request.sketch} />
          <p>Boceto hecho con IA. El diseño que te tatúan lo prepara el tatuador.</p>
        </>
      )}
      <Facts facts={[["Idea", request.idea], ...describeRequest(request)]} />
    </Card>
  );
}

// Aviso grande: dibujo, qué pasó y qué hacer
export function Notice({
  tone = "bone",
  icon,
  title,
  step,
  children,
}: {
  tone?: "bone" | "sand";
  icon: IconName;
  title: string;
  step?: number;
  children: ReactNode;
}) {
  return (
    <Card tone={tone} className="md:p-10">
      {step !== undefined && <Track step={step} />}
      <Icon name={icon} className="animate-settle my-3 size-[130px]" />
      <h1 className="text-[52px] leading-[1.08] md:text-7xl">{title}</h1>
      <div className="flex max-w-xl flex-col items-start gap-4 text-lg">{children}</div>
    </Card>
  );
}
