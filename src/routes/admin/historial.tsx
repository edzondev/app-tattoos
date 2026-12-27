import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { AdminHeading } from "@/components/admin-heading";
import { CaseRow } from "@/features/cases/case-card";
import { historyQuery } from "@/features/cases/case.functions";
import type { Status } from "@/features/requests/status";

export const Route = createFileRoute("/admin/historial")({
  loader: ({ context }) => context.queryClient.ensureQueryData(historyQuery),
  component: History,
});

const NOTES: Partial<Record<Status, string>> = {
  done: "Terminado",
  closed: "Cerrado",
  quoted: "Venció",
};

function History() {
  const { data: rows } = useSuspenseQuery(historyQuery);
  return (
    <>
      <AdminHeading title="Historial">
        {rows.length > 0
          ? "Toca un caso cerrado o vencido para cotizarlo otra vez"
          : "Todavía no hay casos terminados ni cerrados"}
      </AdminHeading>
      <div className="grid gap-2.5 *:min-w-0 md:grid-cols-2">
        {rows.map((row) => (
          <CaseRow key={row.id} row={row} note={NOTES[row.status] ?? ""} />
        ))}
      </div>
    </>
  );
}
