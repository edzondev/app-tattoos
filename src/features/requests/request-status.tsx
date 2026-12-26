import { useState } from "react";
import type { ReactNode } from "react";

import rose from "@/assets/rosa-sombra.webp";
import snake from "@/assets/serpiente.webp";
import { Alert } from "@/components/ui/alert";
import { BrushButton, Marked } from "@/components/ui/brush";
import { Button, ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon";
import { SketchImage } from "@/features/sketches/sketch-image";
import { dayParts, formatDateTime, formatDay, formatShortDay, formatTime, toDay } from "@/lib/lima";
import { useAction } from "@/lib/use-action";
import { whatsappUrl } from "@/lib/whatsapp";

import { describeRequest, firstName, formatCode, formatSoles } from "./labels";
import { claimRequest, requestNewDates } from "./request.functions";
import type { ClientRequest } from "./request.server";

type Props = { request: ClientRequest; token: string };

// Lo nuevo sale arriba y el botón está abajo: sin esto, quien lo tocó no ve qué cambió
const showResult = (done: boolean) => done && scrollTo({ top: 0 });

const STEPS = ["Enviada", "Cotizada", "Adelanto", "Cita"];

function Track({ step }: { step: number }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5 text-[15px]">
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

function StudioWhatsapp({
  request: { id, studioWhatsapp },
  text,
  kind = "solid",
  children = "Escribir por WhatsApp",
}: {
  request: ClientRequest;
  text: string;
  kind?: "solid" | "line";
  children?: ReactNode;
}) {
  return (
    studioWhatsapp && (
      <ButtonAnchor
        kind={kind}
        href={whatsappUrl(studioWhatsapp, `Hola, soy del código ${formatCode(id)}. ${text}`)}
        className="min-h-14"
      >
        {children}
      </ButtonAnchor>
    )
  );
}

function Sent({ request }: { request: ClientRequest }) {
  return (
    <Card>
      <h2 className="text-[28px] md:text-[34px]">Lo que nos mandaste</h2>
      {request.sketch && (
        <>
          <SketchImage token={request.sketch} />
          <p>Boceto hecho con IA. El diseño que te tatúan lo prepara el tatuador.</p>
        </>
      )}
      <Facts facts={[["Idea", request.idea], ...describeRequest(request)]} />
    </Card>
  );
}

// Aviso grande: dibujo, qué pasó y qué hacer
function Notice({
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

function Received({ request }: { request: ClientRequest }) {
  return (
    <>
      <Card className="overflow-hidden md:gap-7 md:p-10 lg:min-h-[720px]">
        <Track step={0} />
        <h1 className="relative z-1 text-[clamp(60px,8.6vw,124px)] leading-[1.05] wrap-anywhere">
          {firstName(request.name)}, ya tenemos <Marked>tu idea</Marked>
        </h1>
        <p className="relative z-1 max-w-[400px] text-lg md:text-xl">
          {request.price === null
            ? "El tatuador la revisa y te escribe por WhatsApp con el precio final y tres fechas. Guarda este enlace."
            : "El tatuador ya sabe que necesitas otras fechas. Te escribe por WhatsApp cuando las tenga."}
        </p>
        <img
          src={snake}
          alt="Serpiente en tinta negra sobre un sol naranja"
          width={800}
          height={800}
          className="animate-settle mx-auto -mb-10 w-[340px] max-w-full md:absolute md:-right-20 md:-bottom-8 md:mb-0 md:w-[420px]"
        />
      </Card>
      <Sent request={request} />
    </>
  );
}

function DateChoice({
  date,
  free,
  checked,
  onChange,
}: {
  date: Date;
  free: boolean;
  checked: boolean;
  onChange: () => void;
}) {
  const { weekday, number, month } = dayParts(toDay(date));
  return (
    <label
      className={`has-focus-visible:outline-ink relative flex flex-col items-center gap-0.5 overflow-hidden rounded-[20px] border-2 pb-3.5 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${
        free
          ? "press border-ink has-checked:bg-ink has-checked:text-bone cursor-pointer bg-[#fffdf7]"
          : "border-mute bg-sand text-mute border-dashed"
      }`}
    >
      <input
        type="radio"
        name="date"
        checked={checked}
        disabled={!free}
        onChange={onChange}
        aria-label={`${formatDateTime(date)}${free ? "" : ", ya la tomaron"}`}
        className="peer sr-only"
      />
      <span
        className={`w-full py-1.5 font-bold capitalize ${free ? "border-ink bg-sand peer-checked:bg-orange text-ink border-b-2 transition-colors" : ""}`}
      >
        {weekday.slice(0, 3)}
      </span>
      <span
        className={`font-display pt-1.5 text-[58px] leading-[1.15] ${free ? "" : "line-through"}`}
      >
        {number}
      </span>
      <span className="text-[15px]">{month}</span>
      <span className="text-[15px] font-bold whitespace-nowrap">
        {free ? formatTime(date) : "Tomada"}
      </span>
    </label>
  );
}

function CopyNumber({ number }: { number: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      kind="line"
      onClick={async () => {
        await navigator.clipboard.writeText(number);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }}
    >
      <span aria-live="polite">
        <span key={String(copied)} className="appear block">
          {copied ? "Número copiado" : "Copiar número"}
        </span>
      </span>
    </Button>
  );
}

function Quoted({ request, token }: Props) {
  const { run, busy, failed } = useAction();
  const [chosen, setChosen] = useState<number>();
  const [lost, setLost] = useState<Date>();

  const { price, deposit, dates, expiresAt, depositMissing, payHolder, payNumber, cancelPolicy } =
    request;
  const free = dates.filter((option) => option.free);
  // Si la elegida se ocupa mientras mira la página, pasa a la siguiente libre
  const selected = free.find(({ date }) => date.getTime() === chosen) ?? free[0];
  const total = price ?? 0;
  const advance = deposit ?? 0;

  const claim = async () => {
    const done = await run(async () => {
      if (!selected) {
        return;
      }
      const claimed = await claimRequest({ data: { token, date: selected.date } });
      setLost(claimed ? undefined : selected.date);
    });
    showResult(done);
  };

  return (
    <>
      <div className="flex flex-col gap-2.5 md:gap-4">
        {lost ? (
          <Card tone="sand" className="md:p-10">
            <Track step={1} />
            <div role="alert" className="flex flex-col gap-3">
              <h1 className="text-[52px] leading-[1.08]">
                El {formatShortDay(toDay(lost))} lo acaban de tomar
              </h1>
              <p className="text-lg">
                Elige otra fecha antes de yapear. Si ya yapeaste, tu adelanto vale igual para la
                nueva.
              </p>
            </div>
          </Card>
        ) : (
          depositMissing && (
            <Notice tone="sand" icon="coins" step={1} title="No encontramos tu Yape">
              <p>
                El tatuador revisó y los {formatSoles(advance)} no aparecen. Mira en tu app si el
                pago salió y a qué número. Si no salió, elige tu fecha y yapea otra vez.
              </p>
              <StudioWhatsapp request={request} text="Sí mandé mi adelanto. Lo envié a las ">
                Sí salió, escribir por WhatsApp
              </StudioWhatsapp>
            </Notice>
          )
        )}
        <Card tone="orange" className="md:p-10">
          {!lost && !depositMissing && <Track step={1} />}
          <div>
            <p className="text-[19px] font-bold">Tu precio final</p>
            <h1 className="text-[clamp(100px,30vw,190px)] leading-[1.1] whitespace-nowrap lg:text-[clamp(110px,13vw,190px)]">
              {formatSoles(total)}
            </h1>
          </div>
          <p className="text-lg">
            Separas con {formatSoles(advance)}.
            {total > advance &&
              ` Los ${formatSoles(total - advance)} que faltan los pagas el día de la cita.`}
          </p>
        </Card>
        <div className="max-lg:hidden">
          <Sent request={request} />
        </div>
      </div>
      <div className="flex flex-col gap-2.5 md:gap-4">
        <Card>
          <h2 className="text-[32px]">Elige tu fecha</h2>
          <div role="radiogroup" aria-label="Fecha de tu cita" className="grid grid-cols-3 gap-2.5">
            {dates.map(({ date, free: isFree }) => (
              <DateChoice
                key={date.getTime()}
                date={date}
                free={isFree}
                checked={date === selected?.date}
                onChange={() => setChosen(date.getTime())}
              />
            ))}
          </div>
        </Card>
        <Card tone="blue">
          <h2 className="text-[32px]">Yapea el adelanto</h2>
          <div className="flex items-center justify-between gap-4">
            <p className="font-display text-[64px] leading-[1.15] whitespace-nowrap">
              {formatSoles(advance)}
            </p>
            <p className="min-w-0 leading-snug wrap-anywhere">
              A nombre de
              <br />
              <strong>{payHolder}</strong>
              <br />
              Yape o Plin
              <br />
              <strong>{payNumber}</strong>
            </p>
          </div>
          <CopyNumber number={payNumber} />
        </Card>
        {failed && (
          <Alert title="No se pudo avisar">Revisa tu internet y toca otra vez «Ya yapeé».</Alert>
        )}
        <p className="text-ash px-2 text-[15px]">
          {expiresAt && `Vence el ${formatDay(toDay(expiresAt))}. `}
          Puedes cambiar la fecha una vez, gratis, si avisas 48 horas antes. {cancelPolicy}
        </p>
        <div className="bg-ink border-edge max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:-mx-2.5 max-lg:border-t-2 max-lg:px-3 max-lg:pt-2.5 max-lg:pb-[max(1rem,env(safe-area-inset-bottom))]">
          <BrushButton onClick={claim} disabled={busy} className="min-h-[76px] w-full">
            {busy ? "Avisando" : "Ya yapeé"}
          </BrushButton>
        </div>
      </div>
    </>
  );
}

function Expired({ request, token }: Props) {
  const { run, busy, failed } = useAction();
  const { expired, expiresAt, price } = request;

  const ask = async () => showResult(await run(() => requestNewDates({ data: token })));

  return (
    <>
      <Notice
        tone="sand"
        icon="hourglass"
        step={1}
        title={expired ? "Tu cotización venció" : "Ya tomaron tus fechas"}
      >
        <p>
          {expired && expiresAt && `Era válida hasta el ${formatDay(toDay(expiresAt))}. `}
          Pide fechas nuevas y el tatuador te confirma si el precio sigue en{" "}
          {formatSoles(price ?? 0)}.
        </p>
        {failed && <Alert title="No se pudo pedir">Revisa tu internet e intenta otra vez.</Alert>}
        <BrushButton onClick={ask} disabled={busy}>
          Pedir fechas nuevas
        </BrushButton>
      </Notice>
      <Sent request={request} />
    </>
  );
}

function Reviewing({ request }: { request: ClientRequest }) {
  const { appointment, price, deposit } = request;
  return (
    <>
      <Notice icon="search" step={2} title="Estamos revisando tu Yape">
        <p>El tatuador mira su app y te escribe por WhatsApp apenas lo confirme.</p>
        <StudioWhatsapp request={request} kind="line" text="Ya mandé mi adelanto." />
      </Notice>
      {appointment && (
        <Card tone="blue">
          <p className="text-lg font-bold">Fecha apartada para ti</p>
          <p className="font-display text-[clamp(64px,19vw,82px)] leading-[1.2] whitespace-nowrap uppercase">
            {formatShortDay(toDay(appointment))}
          </p>
          <Facts
            facts={[
              ["Hora", formatTime(appointment)],
              ["Adelanto", formatSoles(deposit ?? 0)],
              ["Pagas ese día", formatSoles((price ?? 0) - (deposit ?? 0))],
            ]}
          />
        </Card>
      )}
    </>
  );
}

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

function Booked({ request }: { request: ClientRequest }) {
  const { id, appointment, price, deposit, address } = request;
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
                ...(address ? [["Lugar", address] satisfies [string, string]] : []),
                ["Pagas ese día", formatSoles((price ?? 0) - (deposit ?? 0))],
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

function Done({ request }: { request: ClientRequest }) {
  return (
    <>
      <Notice icon="heart" step={3} title={`Gracias, ${firstName(request.name)}`}>
        <p>
          Tu tatuaje está terminado. Si tienes una duda mientras sana, escríbenos.
          {request.reviewUrl && " Tu reseña ayuda a que más gente nos encuentre."}
        </p>
        {request.reviewUrl && (
          <ButtonAnchor href={request.reviewUrl} target="_blank" rel="noreferrer">
            Dejar una reseña en Google
          </ButtonAnchor>
        )}
        <StudioWhatsapp
          request={request}
          kind={request.reviewUrl ? "line" : "solid"}
          text="Tengo una duda sobre mi tatuaje."
        />
      </Notice>
      <Sent request={request} />
    </>
  );
}

function Closed({ request }: { request: ClientRequest }) {
  const neverQuoted = request.price === null;
  return (
    <>
      <Notice
        icon="broken-link"
        title={neverQuoted ? "Esta vez no podemos hacerlo" : "Tu solicitud está cerrada"}
      >
        <p>
          {neverQuoted
            ? "El tatuador revisó tu idea y no puede tomarla. Te explica el motivo por WhatsApp. No has pagado nada."
            : "Si todavía quieres tatuarte, manda tu idea otra vez y la vemos."}
        </p>
        <ButtonLink to="/cotizar">Mandar otra idea</ButtonLink>
        <StudioWhatsapp request={request} kind="line" text="Tengo una duda sobre mi solicitud." />
      </Notice>
      <Sent request={request} />
    </>
  );
}

export function RequestStatus({ request, token }: Props) {
  switch (request.status) {
    case "new":
      return <Received request={request} />;
    case "quoted":
      return request.expired || !request.dates.some(({ free }) => free) ? (
        <Expired request={request} token={token} />
      ) : (
        <Quoted request={request} token={token} />
      );
    case "deposit_claimed":
      return <Reviewing request={request} />;
    case "booked":
      return <Booked request={request} />;
    case "done":
      return <Done request={request} />;
    case "closed":
      return <Closed request={request} />;
  }
}
