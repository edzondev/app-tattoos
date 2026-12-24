import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AdminHeading } from "@/components/admin-heading";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { WorkForm } from "@/features/works/work-form";
import { workAlt, WorkCaption } from "@/features/works/work-gallery";
import type { Work } from "@/features/works/work-gallery";
import { getWorks, removeWork } from "@/features/works/work.functions";
import { useAction } from "@/lib/use-action";

export const Route = createFileRoute("/admin/trabajos")({
  loader: () => getWorks(),
  component: Works,
});

function Works() {
  const works = Route.useLoaderData();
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
  const { run, busy, failed } = useAction();
  const [asking, setAsking] = useState(false);

  const remove = () => run(() => removeWork({ data: work.id }));

  return (
    <li className="flex flex-col gap-2.5">
      <img
        src={`/trabajos/${work.id}`}
        alt={workAlt(work)}
        loading="lazy"
        className="aspect-4/5 w-full rounded-[22px] object-cover"
      />
      <p className="px-1.5 leading-snug">
        <WorkCaption work={work} />
      </p>
      <Button
        kind={asking ? "orange" : "line"}
        disabled={busy}
        onClick={asking ? remove : () => setAsking(true)}
        className="px-3"
      >
        {asking ? "Sí, borrar" : "Borrar"}
      </Button>
      {failed && <Alert title="No se borró">Intenta otra vez.</Alert>}
    </li>
  );
}
