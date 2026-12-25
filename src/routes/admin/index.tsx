import { createFileRoute, Link } from "@tanstack/react-router";

import { AdminHeading } from "@/components/admin-heading";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { AppointmentCard, CaseRow, PendingCard } from "@/features/cases/case-card";
import { getInbox } from "@/features/cases/case.functions";
import { PushCard } from "@/features/push/push-card";
import { getVapidPublicKey } from "@/features/push/push.functions";
import { formatSoles } from "@/features/requests/labels";
import { formatDay, toDay } from "@/lib/lima";

export const Route = createFileRoute("/admin/")({
  loader: async () => {
    const [inbox, vapidPublicKey] = await Promise.all([getInbox(), getVapidPublicKey()]);
    return { ...inbox, vapidPublicKey };
  },
  component: Today,
});

const GRID = "grid gap-2.5 *:min-w-0 md:grid-cols-2 lg:gap-4 xl:grid-cols-3";
const ARCHIVE_LINK = "px-2 py-3 font-bold underline decoration-2 underline-offset-4";

function Today() {
  const {
    pending,
    waiting,
    appointments,
    now,
    artistName,
    ready,
    legalReady,
    openComplaints,
    vapidPublicKey,
  } = Route.useLoaderData();
  return (
    <>
      <AdminHeading title={pending.length > 0 ? `${pending.length} por atender` : "Todo al día"}>
        {formatDay(toDay(now))}
      </AdminHeading>

      {!ready && (
        <Card tone="sand" className="items-start">
          <h2 className="text-[28px]">Antes de cotizar</h2>
          <p>Pon tus días, tus horas y tu Yape. Sin eso no hay fechas ni a dónde pagar.</p>
          <ButtonLink to="/admin/ajustes">Ir a Ajustes</ButtonLink>
        </Card>
      )}

      {openComplaints > 0 && (
        <Card tone="sand" className="items-start">
          <h2 className="text-[28px]">
            {openComplaints === 1 ? "Un reclamo" : `${openComplaints} reclamos`} por responder
          </h2>
          <p>La ley da 15 días hábiles para contestar por correo.</p>
          <ButtonLink to="/admin/reclamos">Responder</ButtonLink>
        </Card>
      )}

      {pending.length > 0 ? (
        <div className={GRID}>
          {pending.map((row) => (
            <PendingCard key={row.id} row={row} now={now} artistName={artistName} />
          ))}
        </div>
      ) : (
        <Card tone="blue" className="items-start">
          <Icon name="lotus" className="size-28" />
          <h2 className="text-[34px]">Nadie espera respuesta</h2>
          <p className="text-lg">Cuando alguien mande una idea, te llega un aviso.</p>
        </Card>
      )}

      <PushCard vapidPublicKey={vapidPublicKey} onlyIfOff />

      {appointments.length > 0 && (
        <section>
          <h2 className="px-2 pt-3 pb-3 text-[28px]">Citas</h2>
          <div className={GRID}>
            {appointments.map((row) => (
              <AppointmentCard key={row.id} row={row} now={now} artistName={artistName} />
            ))}
          </div>
        </section>
      )}

      {waiting.length > 0 && (
        <section>
          <h2 className="px-2 pt-3 pb-3 text-[28px]">Esperando su respuesta</h2>
          <div className={GRID}>
            {waiting.map((row) => (
              <CaseRow key={row.id} row={row} note={formatSoles(row.price ?? 0)} />
            ))}
          </div>
        </section>
      )}

      {ready && !legalReady && (
        <Card tone="sand" className="items-start">
          <h2 className="text-[28px]">Para salir en Google</h2>
          <p>
            Faltan tu RUC y tus datos legales. Mientras tanto, la web solo se abre con el enlace.
          </p>
          <ButtonLink to="/admin/ajustes">Ir a Ajustes</ButtonLink>
        </Card>
      )}

      <nav aria-label="Archivo" className="flex flex-wrap gap-x-7">
        <Link to="/admin/historial" className={ARCHIVE_LINK}>
          Ver los casos terminados y cerrados
        </Link>
        <Link to="/admin/reclamos" className={ARCHIVE_LINK}>
          Libro de Reclamaciones
        </Link>
      </nav>
    </>
  );
}
