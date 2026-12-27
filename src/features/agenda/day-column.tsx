import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SaveFailure } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { firstName, formatBalance, ZONE_LABELS } from "@/features/requests/labels";
import { formatTime, toHour } from "@/lib/lima";

import { deleteNote, saveNote, setDayOpen } from "./agenda.functions";
import { noteSchema } from "./agenda.schema";
import type { AgendaDay } from "./agenda.server";

type Slot = AgendaDay["slots"][number];

const BOX = "rounded-card flex flex-col gap-2 p-4";

function ClientSlot({ startsAt, client }: Slot & { client: NonNullable<Slot["client"]> }) {
  const toReview = client.status === "deposit_claimed";
  return (
    <Link
      to="/admin/solicitudes/$id"
      params={{ id: client.id }}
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
            : `Cóbrale ${formatBalance(client)}`}
      </strong>
    </Link>
  );
}

function NoteSlot({ startsAt, label }: Slot) {
  const remove = useMutation({ mutationFn: () => deleteNote({ data: startsAt }) });
  return (
    <div className={`${BOX} bg-blue text-ink`}>
      <strong>{formatTime(startsAt)}</strong>
      <span className="font-bold wrap-anywhere">{label}</span>
      <Button
        kind="line"
        disabled={remove.isPending}
        onClick={() => remove.mutate()}
        className="min-h-12 px-4"
      >
        Quitar
      </Button>
      {remove.isError && <SaveFailure />}
    </div>
  );
}

function FreeSlot({ startsAt }: Slot) {
  const [writing, setWriting] = useState(false);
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
      {writing && <NoteForm startsAt={startsAt} />}
    </div>
  );
}

function NoteForm({ startsAt }: { startsAt: Date }) {
  const save = useMutation({
    mutationFn: (data: { startsAt: Date; label: string }) => saveNote({ data }),
  });
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues: { startsAt, label: "" },
    validators: { onDynamic: noteSchema },
    onSubmit: ({ value }) => save.mutate(value),
  });
  return (
    <Form form={form} className="flex flex-col gap-2">
      <form.AppField name="label">
        {(field) => <field.TextField label="Quién viene" maxLength={80} autoComplete="off" />}
      </form.AppField>
      <Button type="submit" kind="orange" disabled={save.isPending}>
        Guardar
      </Button>
      {save.isError && <SaveFailure />}
    </Form>
  );
}

// "15:00". Se ordena sola como texto
export const timeOf = ({ startsAt }: Slot) => toHour(startsAt);

type DayColumnProps = {
  day: AgendaDay;
  past: boolean;
  // Las horas de la semana, una por fila en la computadora
  times: Array<string>;
  className: string;
};

export function DayColumn({ day, past, times, className }: DayColumnProps) {
  const toggle = useMutation({
    mutationFn: (open: boolean) => setDayOpen({ data: { day: day.date, open } }),
  });
  const hasFree = day.slots.some(({ client, label }) => !client && !label);
  const isClosed = day.blocked || !day.works;
  // La última fila es la del botón que cierra el día
  const rows = times.length + 1;

  return (
    <div
      style={{ gridRow: `span ${rows}` }}
      className={`flex min-w-0 flex-col gap-2.5 lg:grid lg:grid-rows-subgrid ${className}`}
    >
      {day.slots.map((slot) => (
        <div
          key={slot.startsAt.getTime()}
          style={{ gridRow: times.indexOf(timeOf(slot)) + 1 }}
          className="grid min-w-0"
        >
          {slot.client ? (
            <ClientSlot {...slot} client={slot.client} />
          ) : slot.label ? (
            <NoteSlot {...slot} />
          ) : (
            <FreeSlot {...slot} />
          )}
        </div>
      ))}
      {isClosed && (
        <div
          style={{ gridRow: day.slots.length > 0 ? rows : `1 / span ${rows}` }}
          className={`${BOX} bg-coal text-ash items-center justify-center text-center`}
        >
          {day.blocked && <Icon name="sleep" className="text-orange size-14" />}
          <p>{day.blocked ? "Día cerrado" : "No atiendes"}</p>
          {day.blocked ? (
            <Button
              kind="line"
              onClick={() => toggle.mutate(true)}
              disabled={toggle.isPending}
              className="text-bone min-h-12 px-4"
            >
              Abrir
            </Button>
          ) : (
            <ButtonLink
              to="/admin/ajustes"
              kind="line"
              aria-label="Cambiar tu horario"
              className="text-bone min-h-12 px-4"
            >
              Cambiar
            </ButtonLink>
          )}
        </div>
      )}
      {day.works && hasFree && !past && (
        <Button
          kind="line"
          onClick={() => toggle.mutate(false)}
          disabled={toggle.isPending}
          style={{ gridRow: rows }}
          className="px-3 lg:self-start"
        >
          No atender<span className="lg:sr-only">&nbsp;este día</span>
        </Button>
      )}
      {toggle.isError && <SaveFailure />}
    </div>
  );
}
