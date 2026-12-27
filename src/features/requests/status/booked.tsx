import rose from "@/assets/rosa-sombra.webp";
import { ButtonAnchor } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { Icon } from "@/components/ui/icon";
import { formatDateTime, formatShortDay, formatTime, toDay } from "@/lib/lima";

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

// Abre Google Calendar con la cita ya escrita
function calendarUrl(startsAt: Date, address: string) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Mi tatuaje en Inkyra",
    dates: `${stamp(startsAt)}/${stamp(new Date(startsAt.getTime() + SESSION_MS))}`,
    location: address,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function Booked({ request }: { request: ClientRequest }) {
  const { id, appointment, deposit, address } = request;
  if (!appointment) {
    return null;
  }
  return (
    <>
      <div className="flex flex-col gap-2.5 md:gap-4">
        <div>
          <Card className="md:p-10">
            <Track step={3} />
            <div>
              <p className="text-[19px] font-bold">Tu cita está confirmada</p>
              <h1 className="pt-3 text-[clamp(84px,26vw,128px)] leading-[1.15]">
                {formatShortDay(toDay(appointment))}
              </h1>
            </div>
            <Facts
              facts={[
                ["Hora", formatTime(appointment)],
                ["Lugar", address],
                ["Pagas ese día", formatBalance(request)],
              ]}
            />
          </Card>
          <Card tone="orange" className="border-ink flex-row items-center border-t-4 border-dashed">
            <img src={rose} alt="" width={480} height={480} className="w-[120px]" />
            <p>
              <span className="font-display block text-[32px]">{formatCode(id)}</span>
              Adelanto de {formatSoles(deposit ?? 0)} recibido
            </p>
          </Card>
        </div>
        <div className="flex flex-wrap gap-2.5 *:flex-1 *:first:basis-full">
          <ButtonAnchor
            kind="orange"
            href={calendarUrl(appointment, address)}
            target="_blank"
            rel="noreferrer"
          >
            Agregar al calendario
          </ButtonAnchor>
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
            text={`Quiero cambiar mi cita del ${formatDateTime(appointment)}`}
          >
            Cambiar la fecha
          </StudioWhatsapp>
        </div>
      </div>
      <section>
        <h2 className="px-2 pt-3 pb-4 text-[40px]">Antes de venir</h2>
        <ul className="grid grid-cols-2 gap-2.5">
          {PREPARE.map(({ icon, text }) => (
            <li
              key={icon}
              className="rounded-card border-edge flex flex-col gap-3 border-2 p-5 font-semibold"
            >
              <Icon name={icon} className="text-orange size-12" />
              {text}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
