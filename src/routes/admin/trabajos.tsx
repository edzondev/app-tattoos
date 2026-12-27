import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AdminHeading } from "@/components/admin-heading";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WorkForm } from "@/features/works/work-form";
import { workAlt, WorkCaption } from "@/features/works/work-gallery";
import type { Work } from "@/features/works/work-gallery";
import { removeWork, worksQuery } from "@/features/works/work.functions";

export const Route = createFileRoute("/admin/trabajos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(worksQuery),
  component: Works,
});

function Works() {
  const { data: works } = useSuspenseQuery(worksQuery);
  return (
    <>
      <AdminHeading title="Trabajos">Lo que ven los clientes en la portada</AdminHeading>
      <div className="grid gap-5 lg:grid-cols-[380px_1fr] lg:items-start">
        <WorkForm />
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3">
          {works.map((work) => (
            <WorkItem key={work.id} work={work} />
          ))}
        </ul>
      </div>
    </>
  );
}

function WorkItem({ work }: { work: Work }) {
  const remove = useMutation({ mutationFn: () => removeWork({ data: work.id }) });
  const [asking, setAsking] = useState(false);

  return (
    <li className="flex flex-col gap-2.5">
      <img
        src={`/trabajos/${work.id}`}
        alt={workAlt(work)}
        loading="lazy"
        className="rounded-inner aspect-4/5 w-full object-cover"
      />
      <p className="px-1.5 leading-snug">
        <WorkCaption work={work} />
      </p>
      <Button
        kind={asking ? "orange" : "line"}
        disabled={remove.isPending}
        onClick={() => (asking ? remove.mutate() : setAsking(true))}
        className="px-3"
      >
        {asking ? "Sí, borrar" : "Borrar"}
      </Button>
      {remove.isError && <Alert title="No se borró">Intenta otra vez.</Alert>}
    </li>
  );
}
