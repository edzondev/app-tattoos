import { useMutation } from "@tanstack/react-query";

import snake from "@/assets/serpiente.webp";
import { Alert } from "@/components/ui/alert";
import { BrushButton, Marked } from "@/components/ui/brush";
import { ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { formatDay, formatShortDay, formatTime, toDay } from "@/lib/lima";
import { requestUrl } from "@/lib/site";
import { shareUrl } from "@/lib/whatsapp";

import { firstName, formatBalance, formatSoles } from "../labels";
import { requestNewDates } from "../request.functions";
import type { ClientRequest } from "../request.server";
import { Booked } from "./booked";
import { Notice, Sent, showNews, StudioWhatsapp, Track } from "./parts";
import { Quoted } from "./quoted";

type Props = { request: ClientRequest; token: string };

function Received({ request, token }: Props) {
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
        <ButtonAnchor
          kind="line"
          href={shareUrl(`Mi solicitud en Inkyra: ${requestUrl(token)}`)}
          target="_blank"
          rel="noreferrer"
          className="relative z-1 self-start"
        >
          Guardarlo en mi WhatsApp
        </ButtonAnchor>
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

function Expired({ request, token }: Props) {
  const { expired, expiresAt, price } = request;

  const ask = useMutation({
    mutationFn: () => requestNewDates({ data: token }),
    onSuccess: showNews,
  });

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
        {ask.isError && (
          <Alert title="No se pudo pedir">Revisa tu internet e intenta otra vez.</Alert>
        )}
        <BrushButton onClick={() => ask.mutate()} disabled={ask.isPending}>
          Pedir fechas nuevas
        </BrushButton>
      </Notice>
      <Sent request={request} />
    </>
  );
}

function Reviewing({ request }: { request: ClientRequest }) {
  const { appointment, deposit } = request;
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
              ["Pagas ese día", formatBalance(request)],
            ]}
          />
        </Card>
      )}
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
      return <Received request={request} token={token} />;
    case "quoted":
      return request.expired || !request.dates.some(({ free }) => free) ? (
        <Expired request={request} token={token} />
      ) : (
        <Quoted request={request} token={token} />
      );
    case "deposit_claimed":
      return <Reviewing request={request} />;
    case "booked":
      return <Booked request={request} token={token} />;
    case "done":
      return <Done request={request} />;
    case "closed":
      return <Closed request={request} />;
  }
}
