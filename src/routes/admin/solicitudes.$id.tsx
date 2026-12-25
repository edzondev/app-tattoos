import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";

import { AdminHeading } from "@/components/admin-heading";
import { Button, ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { CaseFailure } from "@/features/cases/case-card";
import { getCase, moveCase } from "@/features/cases/case.functions";
import type { CaseDetail } from "@/features/cases/case.server";
import { helloMessage, movedMessage } from "@/features/cases/messages";
import { QuoteForm, SlotSelect } from "@/features/cases/quote-form";
import { useCaseAction, useSaveThenWrite } from "@/features/cases/use-case-action";
import { describeRequest, firstName, formatCode, formatSoles } from "@/features/requests/labels";
import { SketchImages } from "@/features/sketches/sketch-images";
import { formatAgo, formatDateTime } from "@/lib/lima";
import { whatsappUrl } from "@/lib/whatsapp";

export const Route = createFileRoute("/admin/solicitudes/$id")({
  loader: async ({ params }) => {
    const id = Number(params.id);
    const found = Number.isInteger(id) && id > 0 ? await getCase({ data: id }) : null;
    if (!found) {
      throw notFound();
    }
    return found;
  },
  component: CasePage,
  notFoundComponent: () => (
    <AdminHeading title="No existe">Esta solicitud ya no está. Vuelve a Hoy.</AdminHeading>
  ),
});

function CasePage() {
  const row = Route.useLoaderData();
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
                ...(price === null ? [] : [["Precio", formatSoles(price)] satisfies Fact]),
                ...(deposit === null ? [] : [["Adelanto", formatSoles(deposit)] satisfies Fact]),
              ]}
            />
            {row.sketches.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-bold">Pidió un boceto con IA. Es solo para conversar la idea</p>
                <SketchImages path={new URL(row.link).pathname} sketches={row.sketches} />
              </div>
            )}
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
          {isQuotable && !row.ready && (
            <Card tone="sand" className="items-start">
              <h2 className="text-[28px]">Antes de cotizar</h2>
              <p>Pon tus días, tus horas y tu Yape. Sin eso no hay fechas ni a dónde pagar.</p>
              <ButtonLink to="/admin/ajustes">Ir a Ajustes</ButtonLink>
            </Card>
          )}
          {isOpen && <CloseCase row={row} />}
        </div>
      </div>
    </>
  );
}

type Fact = [string, string];

function Pictures({ row: { id, name, hasPhoto, coverUp, workId } }: { row: CaseDetail }) {
  return (
    <>
      {hasPhoto && (
        <a href={`/admin/fotos/${id}`} target="_blank" rel="noreferrer">
          <img
            src={`/admin/fotos/${id}`}
            alt={coverUp ? "El tatuaje que quiere tapar" : `Foto que mandó ${firstName(name)}`}
            className="max-h-[420px] w-full rounded-[20px] object-contain"
          />
        </a>
      )}
      {workId && (
        <div className="flex items-center gap-4">
          <img
            src={`/trabajos/${workId}`}
            alt="Tu trabajo"
            className="size-24 rounded-[18px] object-cover"
          />
          <p className="font-bold">Quiere algo como este trabajo tuyo</p>
        </div>
      )}
    </>
  );
}

function Appointment({ row, startsAt }: { row: CaseDetail; startsAt: Date }) {
  const { act, busy, failed } = useCaseAction(row, row.artistName);
  const mover = useSaveThenWrite();
  const [chosen, setChosen] = useState<Date>();
  const target = chosen ?? row.suggestedDates[0];

  const move = (date: Date) =>
    mover.save(() => moveCase({ data: { id: row.id, date } }), {
      number: row.whatsapp,
      text: movedMessage({ ...row, startsAt: date }, row.artistName),
    });

  return (
    <>
      <Card tone="blue">
        <h2 className="text-[34px]">{formatDateTime(startsAt)}</h2>
        {row.status === "booked" ? (
          <>
            <p className="text-lg">
              Cóbrale <strong>{formatSoles((row.price ?? 0) - (row.deposit ?? 0))}</strong>
            </p>
            <Button onClick={() => act("finish")} disabled={busy}>
              Terminado
            </Button>
          </>
        ) : (
          <>
            <p className="text-lg">
              Dice que yapeó <strong>{formatSoles(row.deposit ?? 0)}</strong>
            </p>
            <div className="flex gap-2 *:flex-1">
              <Button onClick={() => act("arrived")} disabled={busy}>
                Sí llegó
              </Button>
              <Button kind="line" onClick={() => act("missing")} disabled={busy}>
                No llegó
              </Button>
            </div>
          </>
        )}
        {failed && <CaseFailure />}
      </Card>
      {target && (
        <Card>
          <h2 className="text-[28px]">Cambiar la fecha</h2>
          <SlotSelect label="Fecha nueva" slots={row.slots} value={target} onChange={setChosen} />
          <Button kind="line" onClick={() => move(target)} disabled={mover.busy}>
            Cambiar y avisarle
          </Button>
          {mover.failed && <CaseFailure />}
        </Card>
      )}
    </>
  );
}

function CloseCase({ row }: { row: CaseDetail }) {
  const { act, busy, failed } = useCaseAction(row, row.artistName);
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
            <Button onClick={() => act("close")} disabled={busy}>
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
      {failed && <CaseFailure />}
    </>
  );
}
