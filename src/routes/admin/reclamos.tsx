import { createFileRoute } from "@tanstack/react-router";

import { AdminHeading } from "@/components/admin-heading";
import { ComplaintCard } from "@/features/complaints/complaint-card";
import { getComplaints } from "@/features/complaints/complaint.functions";
import { getProvider } from "@/features/settings/settings.functions";

export const Route = createFileRoute("/admin/reclamos")({
  loader: async () => {
    const [complaints, provider] = await Promise.all([getComplaints(), getProvider()]);
    return { complaints, provider };
  },
  component: Complaints,
});

function Complaints() {
  const { complaints, provider } = Route.useLoaderData();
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
