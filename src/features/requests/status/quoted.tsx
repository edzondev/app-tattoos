import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Facts } from "@/components/ui/facts";
import { SketchLink } from "@/features/sketches/sketch-image";
import { dayParts, formatDateTime, formatDay, formatShortDay, formatTime, toDay } from "@/lib/lima";

import { describeRequest, formatBalance, formatSoles } from "../labels";
import { claimRequest } from "../request.functions";
import type { ClientRequest } from "../request.server";
import { Notice, showNews, StudioWhatsapp, Track } from "./parts";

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
      className={`has-focus-visible:outline-ink rounded-inner relative flex flex-col items-center gap-0.5 overflow-hidden border-2 pb-3.5 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${
        free
          ? "press border-ink has-checked:bg-ink has-checked:text-bone bg-cream cursor-pointer"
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
      <span className="text-small">{month}</span>
      <span className="text-small font-bold whitespace-nowrap">
        {free ? formatTime(date) : "Tomada"}
      </span>
    </label>
  );
}

export function Quoted({ request, token }: { request: ClientRequest; token: string }) {
  const [chosen, setChosen] = useState<number>();
  const [lost, setLost] = useState<Date>();

  const { price, deposit, dates, expiresAt, depositMissing, payHolder, payNumber, cancelPolicy } =
    request;
  const free = dates.filter((option) => option.free);
  // Si la elegida se ocupa mientras mira la página, pasa a la siguiente libre
  const selected = free.find(({ date }) => date.getTime() === chosen) ?? free[0];
  const total = price ?? 0;
  const advance = deposit ?? 0;

  const claim = useMutation({
    mutationFn: (date: Date) => claimRequest({ data: { token, date } }),
    onSuccess: (claimed, date) => {
      setLost(claimed ? undefined : date);
      showNews();
    },
  });

  return (
    <>
      <div className="flex flex-col gap-2.5 md:gap-4 lg:self-stretch">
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
        <Card tone="orange" className="@container flex-1 md:p-10 lg:gap-7">
          {!lost && !depositMissing && <Track step={1} />}
          <div>
            <p className="text-[19px] font-bold lg:text-2xl">Tu precio final</p>
            <h1 className="text-[clamp(100px,30vw,190px)] leading-[1.1] whitespace-nowrap lg:text-[clamp(110px,30cqi,232px)]">
              {formatSoles(total)}
            </h1>
          </div>
          <p className="text-lg">
            Separas con {formatSoles(advance)}.
            {total > advance &&
              ` Los ${formatBalance(request)} que faltan los pagas el día de la cita.`}
          </p>
          {/* En el celular lo primero es elegir la fecha: lo que ya mandó no estorba */}
          <div className="mt-auto flex items-center gap-7 max-lg:hidden">
            {request.sketch && (
              <div className="w-[190px] shrink-0">
                <SketchLink token={request.sketch} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <Facts facts={[["Idea", request.idea], ...describeRequest(request)]} />
            </div>
          </div>
        </Card>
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
          <CopyButton text={payNumber} label="Copiar número" copiedLabel="Número copiado" />
        </Card>
        {claim.isError && (
          <Alert title="No se pudo avisar">Revisa tu internet y toca otra vez «Ya yapeé».</Alert>
        )}
        <p className="text-ash text-small px-2">
          {expiresAt && `Vence el ${formatDay(toDay(expiresAt))}. `}
          {cancelPolicy}
        </p>
        <div className="max-lg:bottom-bar max-lg:-mx-2.5">
          <BrushButton
            onClick={() => selected && claim.mutate(selected.date)}
            disabled={claim.isPending}
            className="min-h-[76px] w-full"
          >
            {claim.isPending ? "Avisando" : "Ya yapeé"}
          </BrushButton>
        </div>
      </div>
    </>
  );
}
