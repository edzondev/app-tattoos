import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SaveFailure } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { firstName, formatBalance, ZONE_LABELS } from "@/features/requests/labels";
import { formatTime } from "@/lib/lima";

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

export function DayColumn({ day, past }: { day: AgendaDay; past: boolean }) {
  const toggle = useMutation({
    mutationFn: (open: boolean) => setDayOpen({ data: { day: day.date, open } }),
  });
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
          <Button
            onClick={() => toggle.mutate(true)}
            disabled={toggle.isPending}
            kind="orange"
            className="px-3"
          >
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
        <Button
          kind="line"
          onClick={() => toggle.mutate(false)}
          disabled={toggle.isPending}
          className="px-3"
        >
          No atender este día
        </Button>
      )}
      {toggle.isError && <SaveFailure />}
    </div>
  );
}
