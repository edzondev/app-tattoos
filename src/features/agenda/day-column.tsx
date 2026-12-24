import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { SubmitEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { INPUT } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { firstName, formatSoles, ZONE_LABELS } from "@/features/requests/labels";
import { formatTime } from "@/lib/lima";
import { useAction } from "@/lib/use-action";

import { deleteNote, saveNote, setDayOpen } from "./agenda.functions";
import type { AgendaDay } from "./agenda.server";

type Slot = AgendaDay["slots"][number];

const Failure = () => <Alert title="No se guardó">Revisa tu internet e intenta otra vez.</Alert>;

const BOX = "rounded-card flex flex-col gap-2 p-4";

function ClientSlot({ startsAt, client }: Slot & { client: NonNullable<Slot["client"]> }) {
  const toReview = client.status === "deposit_claimed";
  return (
    <Link
      to="/admin/solicitudes/$id"
      params={{ id: String(client.id) }}
      className={`${BOX} text-ink ${toReview ? "bg-bone" : "bg-orange"}`}
    >
      <strong>{formatTime(startsAt)}</strong>
      <span className="font-display truncate text-[27px] leading-[1.2] uppercase">
        {firstName(client.name)}
      </span>
      <span className="line-clamp-2 leading-snug">{client.idea}</span>
      <span>{ZONE_LABELS[client.zone]}</span>
      <strong>
        {toReview
          ? "Falta ver su Yape"
          : client.status === "done"
            ? "Terminado"
            : `Cóbrale ${formatSoles((client.price ?? 0) - (client.deposit ?? 0))}`}
      </strong>
    </Link>
  );
}

function NoteSlot({ startsAt, label }: Slot) {
  const { run, busy, failed } = useAction();
  return (
    <div className={`${BOX} bg-blue text-ink`}>
      <strong>{formatTime(startsAt)}</strong>
      <span className="font-bold wrap-anywhere">{label}</span>
      <Button
        kind="line"
        disabled={busy}
        onClick={() => run(() => deleteNote({ data: startsAt }))}
        className="min-h-12 px-4"
      >
        Quitar
      </Button>
      {failed && <Failure />}
    </div>
  );
}

function FreeSlot({ startsAt }: Slot) {
  const { run, busy, failed } = useAction();
  const [writing, setWriting] = useState(false);

  async function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = String(new FormData(event.currentTarget).get("label"));
    await run(() => saveNote({ data: { startsAt, label } }));
  }

  return (
    <div className={`${BOX} border-edge border-2`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          <strong>{formatTime(startsAt)}</strong>
          <br />
          <span className="text-ash">Libre</span>
        </p>
        {!writing && (
          <Button kind="line" onClick={() => setWriting(true)} className="min-h-12 px-4">
            Agregar
          </Button>
        )}
      </div>
      {writing && (
        <form onSubmit={add} className="flex flex-col gap-2">
          <input
            name="label"
            aria-label="Quién viene o qué harás"
            placeholder="Quién viene"
            required
            minLength={2}
            maxLength={80}
            autoComplete="off"
            className={INPUT}
          />
          <Button type="submit" kind="orange" disabled={busy}>
            Guardar
          </Button>
        </form>
      )}
      {failed && <Failure />}
    </div>
  );
}

export function DayColumn({ day, past }: { day: AgendaDay; past: boolean }) {
  const { run, busy, failed } = useAction();
  const toggle = (open: boolean) => run(() => setDayOpen({ data: { day: day.date, open } }));
  const hasFree = day.slots.some(({ client, label }) => !client && !label);

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      {day.slots.map((slot) => {
        const key = slot.startsAt.getTime();
        if (slot.client) {
          return <ClientSlot key={key} {...slot} client={slot.client} />;
        }
        return slot.label ? <NoteSlot key={key} {...slot} /> : <FreeSlot key={key} {...slot} />;
      })}
      {day.blocked && (
        <Card tone="ink" className="gap-3 p-4 md:p-4">
          <Icon name="sleep" className="text-orange size-14" />
          <p className="font-bold">Día cerrado</p>
          <p className="text-ash">Nadie puede elegirlo.</p>
          <Button onClick={() => toggle(true)} disabled={busy} kind="orange" className="px-3">
            Abrir este día
          </Button>
        </Card>
      )}
      {!day.works && day.slots.length === 0 && (
        <Card tone="ink" className="gap-3 p-4 md:p-4">
          <p className="font-bold">No atiendes este día</p>
          <ButtonLink to="/admin/ajustes" kind="line" className="px-3">
            Cambiar horario
          </ButtonLink>
        </Card>
      )}
      {day.works && hasFree && !past && (
        <Button kind="line" onClick={() => toggle(false)} disabled={busy} className="px-3">
          No atender este día
        </Button>
      )}
      {failed && <Failure />}
    </div>
  );
}
