import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  describeRequest,
  firstName,
  formatSize,
  formatSoles,
  ZONE_ICONS,
  ZONE_LABELS,
} from "@/features/requests/labels";
import { sketchUrl } from "@/features/sketches/sketch-image";
import { formatAgo, formatDateTime, formatDay, formatTime, toDay } from "@/lib/lima";
import { whatsappUrl } from "@/lib/whatsapp";

import type { Case } from "./case.server";
import { appointmentReminder } from "./messages";
import { useCaseAction } from "./use-case-action";

type Props = { row: Case; now: Date; artistName: string };

const balance = ({ price, deposit }: Case) => formatSoles((price ?? 0) - (deposit ?? 0));

const rangeOf = (row: Case) => describeRequest(row).at(-1)?.[1];

const placeOf = ({ zone, cm, coverUp }: Case) =>
  [ZONE_LABELS[zone], cm && formatSize(cm), coverUp && "cover-up"].filter(Boolean).join(", ");

function Thumb({ row: { id, zone, sketch, hasPhoto, workId } }: { row: Case }) {
  const photo =
    (sketch && sketchUrl(sketch)) ||
    (hasPhoto && `/admin/fotos/${id}`) ||
    (workId && `/trabajos/${workId}`);
  return photo ? (
    <img src={photo} alt="" className="size-[84px] shrink-0 rounded-[18px] object-cover" />
  ) : (
    <span className="flex size-[84px] shrink-0 items-center justify-center rounded-[18px] bg-[#fffdf7] [--cut:#fffdf7]">
      <Icon name={ZONE_ICONS[zone]} className="size-14" />
    </span>
  );
}

function Summary({ row, aside, children }: { row: Case; aside: string; children: ReactNode }) {
  return (
    <Link
      to="/admin/solicitudes/$id"
      params={{ id: String(row.id) }}
      className="flex items-start gap-3.5"
    >
      <Thumb row={row} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline justify-between gap-2">
          <span className="font-display min-w-0 truncate text-[28px] leading-[1.3] uppercase">
            {firstName(row.name)}
          </span>
          <span className="shrink-0 text-[15px]">{aside}</span>
        </span>
        {children}
      </span>
    </Link>
  );
}

const ACTION = "min-h-[58px] flex-1 px-3 text-lg";

// Un caso por atender: cada estado tiene su botón
export function PendingCard({ row, now, artistName }: Props) {
  const { act, busy, failed } = useCaseAction(row, artistName);
  const ago = formatAgo(row.statusAt, now);

  return (
    <Card tone={row.status === "new" ? "orange" : "bone"} className="gap-3.5 p-5 md:p-5">
      {row.status === "new" && (
        <>
          <Summary row={row} aside={ago}>
            <span className="truncate">{row.idea}</span>
            <span>{placeOf(row)}</span>
            <strong>
              {row.price === null ? rangeOf(row) : `Pide otras fechas, ${formatSoles(row.price)}`}
            </strong>
          </Summary>
          <ButtonLink
            to="/admin/solicitudes/$id"
            params={{ id: String(row.id) }}
            className={ACTION}
          >
            Cotizar
          </ButtonLink>
        </>
      )}
      {row.status === "deposit_claimed" && (
        <>
          <Summary row={row} aside={ago}>
            <span>
              Dice que yapeó <strong>{formatSoles(row.deposit ?? 0)}</strong>
            </span>
            <span className="first-letter:uppercase">
              {row.startsAt && formatDateTime(row.startsAt)}
            </span>
          </Summary>
          <div className="flex gap-2">
            <Button onClick={() => act("arrived")} disabled={busy} className={ACTION}>
              Sí llegó
            </Button>
            <Button kind="line" onClick={() => act("missing")} disabled={busy} className={ACTION}>
              No llegó
            </Button>
          </div>
        </>
      )}
      {row.status === "quoted" && (
        <>
          <Summary row={row} aside={ago}>
            <span>
              Le mandaste <strong>{formatSoles(row.price ?? 0)}</strong>
            </span>
            <span>No ha respondido</span>
          </Summary>
          <Button kind="line" onClick={() => act("remind")} disabled={busy} className={ACTION}>
            Recordarle por WhatsApp
          </Button>
        </>
      )}
      {failed && <CaseFailure />}
    </Card>
  );
}

export function AppointmentCard({ row, now, artistName }: Props) {
  const { act, busy, failed } = useCaseAction(row, artistName);
  const { startsAt } = row;
  if (!startsAt) {
    return null;
  }
  const day = toDay(startsAt);
  const isAhead = day > toDay(now);

  return (
    <Card tone="blue" className="gap-3.5 p-5 md:p-5">
      <Summary row={row} aside={day === toDay(now) ? "hoy" : isAhead ? "mañana" : formatDay(day)}>
        <span className="font-display text-[40px] leading-[1.2] whitespace-nowrap uppercase">
          {formatTime(startsAt)}
        </span>
        <span>{placeOf(row)}</span>
        <span>
          Cóbrale <strong>{balance(row)}</strong>
        </span>
      </Summary>
      {isAhead ? (
        <ButtonAnchor
          kind="line"
          href={whatsappUrl(row.whatsapp, appointmentReminder({ ...row, startsAt }, artistName))}
          className={ACTION}
        >
          Recordarle por WhatsApp
        </ButtonAnchor>
      ) : (
        <Button onClick={() => act("finish")} disabled={busy} className={ACTION}>
          Terminado
        </Button>
      )}
      {failed && <CaseFailure />}
    </Card>
  );
}

export function CaseFailure() {
  return (
    <Alert title="No se guardó">
      Revisa tu internet. Si sigue igual, recarga la página: puede que ya lo hayas atendido.
    </Alert>
  );
}

// Línea compacta para lo que no pide nada ahora
export function CaseRow({ row, note }: { row: Case; note: string }) {
  return (
    <Link
      to="/admin/solicitudes/$id"
      params={{ id: String(row.id) }}
      className="border-edge rounded-card flex min-h-[68px] items-center justify-between gap-4 border-2 px-5 py-3"
    >
      <span className="min-w-0">
        <strong className="block truncate">{row.name}</strong>
        <span className="text-ash block truncate">{row.idea}</span>
      </span>
      <span className="text-ash shrink-0 text-right">{note}</span>
    </Link>
  );
}
