import rose from "@/assets/rosa-relleno.webp";
import { BrushAnchor } from "@/components/ui/brush";
import { ButtonAnchor } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { Icon } from "@/components/ui/icon";
import { formatDateTime, formatShortDay, formatTime, toDay } from "@/lib/lima";
import { requestUrl } from "@/lib/site";

import { formatBalance, formatCode, formatSoles } from "../labels";
import type { ClientRequest } from "../request.server";
import { StudioWhatsapp, Track } from "./parts";

const PREPARE = [
  { icon: "meal", text: "Come bien antes de venir" },
  { icon: "sleep", text: "Duerme bien la noche anterior" },
  { icon: "beer", text: "Nada de alcohol el día antes" },
  { icon: "shirt", text: "Ropa que deje libre la zona" },
  { icon: "id", text: "Trae tu DNI" },
] as const;

const SESSION_MS = 2 * 3_600_000;

// "20270109T200000Z", como lo pide Google Calendar
const stamp = (date: Date) => date.toISOString().replaceAll(/[-:]|\.\d{3}/g, "");

// Abre Google Calendar con la cita ya escrita. Lleva el enlace: es otra forma de volver a esta página
function calendarUrl(startsAt: Date, address: string, token: string) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Mi tatuaje en Inkyra",
    dates: `${stamp(startsAt)}/${stamp(new Date(startsAt.getTime() + SESSION_MS))}`,
    location: address,
    details: requestUrl(token),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

type Appointment = { request: ClientRequest; startsAt: Date };

function CalendarLink({
  request: { address },
  startsAt,
  token,
  className,
}: Appointment & { token: string; className: string }) {
  return (
    <BrushAnchor
      href={calendarUrl(startsAt, address, token)}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      Agregar al calendario
    </BrushAnchor>
  );
}

function Actions({ request, startsAt }: Appointment) {
  const { address } = request;
  return (
    <>
      {address && (
        <ButtonAnchor
          kind="line"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
          target="_blank"
          rel="noreferrer"
        >
          Cómo llegar
        </ButtonAnchor>
      )}
      <StudioWhatsapp
        request={request}
        kind="line"
        text={`Quiero cambiar mi cita del ${formatDateTime(startsAt)}`}
      >
        Cambiar la fecha
      </StudioWhatsapp>
    </>
  );
}

export function Booked({ request, token }: { request: ClientRequest; token: string }) {
  const { id, appointment: startsAt, deposit, address } = request;
  if (!startsAt) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2.5 md:gap-4 lg:col-span-2">
      {/* Un boleto: en el celular el talón va abajo, en la computadora al costado */}
      <section className="grid overflow-clip lg:grid-cols-[minmax(0,1fr)_minmax(320px,26%)]">
        <Card className="@container md:p-10 lg:gap-7">
          <Track step={3} />
          <div>
            <p className="text-[19px] font-bold lg:text-2xl">Tu cita está confirmada</p>
            <h1 className="pt-3 text-[clamp(84px,26vw,128px)] leading-[1.15] lg:pt-6 lg:text-[clamp(110px,22cqi,208px)] lg:whitespace-nowrap">
              {formatShortDay(toDay(startsAt))}
            </h1>
          </div>
          <Facts
            inline
            facts={[
              ["Hora", formatTime(startsAt)],
              ["Lugar", address],
              ["Pagas ese día", formatBalance(request)],
            ]}
          />
          <div className="mt-auto flex flex-wrap items-center gap-3 max-lg:hidden">
            <CalendarLink request={request} startsAt={startsAt} token={token} className="px-12" />
            <Actions request={request} startsAt={startsAt} />
          </div>
        </Card>
        <Card
          tone="orange"
          className="perforated max-lg:flex-row max-lg:items-center lg:justify-between lg:p-9"
        >
          <img
            src={rose}
            alt=""
            width={480}
            height={480}
            className="w-[130px] lg:m-auto lg:w-full lg:max-w-[330px]"
          />
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-3">
            <p className="font-display text-[32px] leading-tight whitespace-nowrap uppercase lg:text-4xl">
              {formatCode(id)}
            </p>
            <p className="lg:text-right">
              <span className="lg:hidden">Adelanto de </span>
              <strong>{formatSoles(deposit ?? 0)}</strong> <br className="max-lg:hidden" />
              recibido
            </p>
          </div>
        </Card>
      </section>
      <div className="flex gap-2.5 *:flex-auto lg:hidden">
        <Actions request={request} startsAt={startsAt} />
      </div>
      <section>
        <h2 className="px-2 pt-3 pb-4 text-[40px] lg:pt-6 lg:text-6xl">Antes de venir</h2>
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-5 lg:gap-4">
          {PREPARE.map(({ icon, text }) => (
            <li
              key={icon}
              className="rounded-card border-edge flex flex-col gap-3 border-2 p-5 font-semibold last:max-lg:col-span-2"
            >
              <Icon name={icon} className="text-orange size-12" />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <div className="bottom-bar -mx-2.5 md:-mx-6 lg:hidden">
        <CalendarLink request={request} startsAt={startsAt} token={token} className="w-full" />
      </div>
    </div>
  );
}
