import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";

import { AdminHeading } from "@/components/admin-heading";
import { NotReadyCard } from "@/components/setup-card";
import { Button, ButtonAnchor } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { CaseFailure } from "@/features/cases/case-card";
import { caseQuery, moveCase } from "@/features/cases/case.functions";
import type { CaseDetail } from "@/features/cases/case.server";
import { helloMessage, movedMessage } from "@/features/cases/messages";
import { QuoteForm } from "@/features/cases/quote-form";
import { SlotSelect } from "@/features/cases/slot-select";
import { useCaseAction, useSaveThenWrite } from "@/features/cases/use-case-action";
import {
  describeRequest,
  firstName,
  formatBalance,
  formatCode,
  formatSoles,
} from "@/features/requests/labels";
import { SketchLink } from "@/features/sketches/sketch-image";
import { formatAgo, formatDateTime } from "@/lib/lima";
import { idSchema } from "@/lib/schema";
import { whatsappUrl } from "@/lib/whatsapp";

export const Route = createFileRoute("/admin/solicitudes/$id")({
  params: { parse: ({ id }) => ({ id: Number(id) }), stringify: ({ id }) => ({ id: String(id) }) },
  loader: ({ context, params: { id } }) => {
    if (!idSchema.safeParse(id).success) {
      throw notFound();
    }
    return context.queryClient.ensureQueryData(caseQuery(id));
  },
  component: CasePage,
  notFoundComponent: () => (
    <AdminHeading title="No existe">Esta solicitud ya no está. Vuelve a Hoy.</AdminHeading>
  ),
});

function CasePage() {
  const { id } = Route.useParams();
  const { data: row } = useSuspenseQuery(caseQuery(id));
  const { status, name, price, deposit } = row;
  const isQuotable = status === "new" || status === "quoted" || status === "closed";
  const isOpen = status !== "done" && status !== "closed";

  return (
    <>
      <Link
        to="/admin"
        className="self-start px-2 py-2.5 font-bold underline decoration-2 underline-offset-4"
      >
        Volver a Hoy
      </Link>
      <AdminHeading title={isQuotable ? `Cotizar a ${firstName(name)}` : firstName(name)}>
        {formatCode(row.id)}, {formatAgo(row.statusAt, row.now)}
      </AdminHeading>
      <div className="grid gap-2.5 *:min-w-0 lg:grid-cols-2 lg:items-start lg:gap-4">
        <div className="flex flex-col gap-2.5 lg:gap-4">
          <Card>
            <Pictures row={row} />
            <p className="text-lg wrap-anywhere">{row.idea}</p>
            <Facts
              facts={[
                ...describeRequest(row),
                ["Precio", price !== null && formatSoles(price)],
                ["Adelanto", deposit !== null && formatSoles(deposit)],
              ]}
            />
            <ButtonAnchor
              kind="line"
              href={whatsappUrl(row.whatsapp, helloMessage(row, row.artistName))}
            >
              Escribirle por WhatsApp
            </ButtonAnchor>
          </Card>
        </div>
        <div className="flex flex-col gap-2.5 lg:gap-4">
          {row.startsAt && isOpen && <Appointment row={row} startsAt={row.startsAt} />}
          {isQuotable && row.ready && <QuoteForm key={row.statusAt.getTime()} row={row} />}
          {isQuotable && !row.ready && <NotReadyCard />}
          {isOpen && <CloseCase row={row} />}
        </div>
      </div>
    </>
  );
}

function Pictures({ row: { id, name, sketch, hasPhoto, coverUp, workId } }: { row: CaseDetail }) {
  return (
    <>
      <div className="grid auto-cols-fr grid-flow-col items-start gap-3 empty:hidden">
        {sketch && (
          <figure>
            <SketchLink token={sketch} />
            <figcaption className="pt-2 font-bold">
              Así imagina su idea. Lo dibujó una IA
            </figcaption>
          </figure>
        )}
        {hasPhoto && (
          <figure>
            <a href={`/admin/fotos/${id}`} target="_blank" rel="noreferrer">
              <img
                src={`/admin/fotos/${id}`}
                alt=""
                className="rounded-inner max-h-[420px] w-full object-contain"
              />
            </a>
            <figcaption className="pt-2 font-bold">
              {coverUp ? "El tatuaje que quiere tapar" : `Foto que mandó ${firstName(name)}`}
            </figcaption>
          </figure>
        )}
      </div>
      {workId && (
        <div className="flex items-center gap-4">
          <img
            src={`/trabajos/${workId}`}
            alt="Tu trabajo"
            className="rounded-inner size-24 object-cover"
          />
          <p className="font-bold">Quiere algo como este trabajo tuyo</p>
        </div>
      )}
    </>
  );
}

function Appointment({ row, startsAt }: { row: CaseDetail; startsAt: Date }) {
  const { act, isPending, isError } = useCaseAction(row, row.artistName);
  const mover = useSaveThenWrite(row.whatsapp);
  const [chosen, setChosen] = useState<Date>();
  const target = chosen ?? row.suggestedDates[0];

  const move = (date: Date) =>
    mover.mutate({
      save: () => moveCase({ data: { id: row.id, date } }),
      text: movedMessage({ ...row, startsAt: date }, row.artistName),
    });

  return (
    <>
      <Card tone="blue">
        <h2 className="text-[34px]">{formatDateTime(startsAt)}</h2>
        {row.status === "booked" ? (
          <>
            <p className="text-lg">
              Cóbrale <strong>{formatBalance(row)}</strong>
            </p>
            <Button onClick={() => act("finish")} disabled={isPending}>
              Terminado
            </Button>
          </>
        ) : (
          <>
            <p className="text-lg">
              Dice que yapeó <strong>{formatSoles(row.deposit ?? 0)}</strong>
            </p>
            <div className="flex gap-2 *:flex-1">
              <Button onClick={() => act("arrived")} disabled={isPending}>
                Sí llegó
              </Button>
              <Button kind="line" onClick={() => act("missing")} disabled={isPending}>
                No llegó
              </Button>
            </div>
          </>
        )}
        {isError && <CaseFailure />}
      </Card>
      {target && (
        <Card>
          <h2 className="text-[28px]">Cambiar la fecha</h2>
          <SlotSelect label="Fecha nueva" slots={row.slots} value={target} onChange={setChosen} />
          <Button kind="line" onClick={() => move(target)} disabled={mover.isPending}>
            Cambiar y avisarle
          </Button>
          {mover.isError && <CaseFailure />}
        </Card>
      )}
    </>
  );
}

function CloseCase({ row }: { row: CaseDetail }) {
  const { act, isPending, isError } = useCaseAction(row, row.artistName);
  const [asking, setAsking] = useState(false);
  const label = row.startsAt ? "Cancelar la cita" : "No puedo hacerlo";

  return (
    <>
      {asking ? (
        <Card tone="sand">
          <p className="font-bold">
            Se cierra el caso y se abre WhatsApp para que le expliques el motivo.
          </p>
          <div className="flex gap-2 *:flex-1">
            <Button onClick={() => act("close")} disabled={isPending}>
              Sí, cerrar
            </Button>
            <Button kind="line" onClick={() => setAsking(false)}>
              Volver
            </Button>
          </div>
        </Card>
      ) : (
        <Button kind="line" onClick={() => setAsking(true)} className="min-h-[58px]">
          {label}
        </Button>
      )}
      {isError && <CaseFailure />}
    </>
  );
}
