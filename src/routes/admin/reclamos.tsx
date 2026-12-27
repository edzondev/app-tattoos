import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { AdminHeading } from "@/components/admin-heading";
import { ComplaintCard } from "@/features/complaints/complaint-card";
import { complaintsQuery } from "@/features/complaints/complaint.functions";
import { providerQuery } from "@/features/settings/settings.functions";

export const Route = createFileRoute("/admin/reclamos")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(complaintsQuery),
      queryClient.ensureQueryData(providerQuery),
    ]),
  component: Complaints,
});

function Complaints() {
  const { data: complaints } = useSuspenseQuery(complaintsQuery);
  const { data: provider } = useSuspenseQuery(providerQuery);
  return (
    <>
      <AdminHeading title="Reclamos">
        {complaints.length > 0
          ? "Se guardan 2 años, como pide la ley"
          : "Nadie ha escrito en el Libro de Reclamaciones"}
      </AdminHeading>
      <div className="grid gap-2.5 *:min-w-0 lg:gap-4 xl:grid-cols-2 xl:items-start">
        {complaints.map((row) => (
          <ComplaintCard key={row.id} row={row} provider={provider} />
        ))}
      </div>
    </>
  );
}
