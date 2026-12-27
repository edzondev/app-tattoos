import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ComplaintForm } from "@/features/complaints/complaint-form";
import { ComplaintSheet, LegalNotes } from "@/features/complaints/complaint-sheet";
import type { Complaint } from "@/features/complaints/complaint.server";
import { describeProvider } from "@/features/complaints/labels";
import { providerQuery, publicSettingsQuery } from "@/features/settings/settings.functions";
import { formatDay } from "@/lib/lima";

export const Route = createFileRoute("/libro-de-reclamaciones")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(providerQuery),
      queryClient.ensureQueryData(publicSettingsQuery),
    ]),
  head: () => ({
    meta: [{ title: "Libro de Reclamaciones, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: ComplaintBook,
});

function ComplaintBook() {
  const { data: provider } = useSuspenseQuery(providerQuery);
  const [sent, setSent] = useState<Complaint>();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-4xl flex-col gap-2.5 px-2.5 md:gap-4 md:px-6">
        <div className="px-2 pt-1.5 pb-2 print:hidden">
          <h1 className="text-[46px] md:text-[76px]">
            {sent ? "Quedó registrado" : "Libro de Reclamaciones"}
          </h1>
          <p role="status" className="text-ash text-lg">
            {sent
              ? `Te respondemos a ${sent.email} hasta el ${formatDay(sent.deadline)}.`
              : describeProvider(provider).join(", ")}
          </p>
        </div>
        {sent ? (
          <Card className="print:p-0">
            <ComplaintSheet row={sent} provider={provider} />
            <Button onClick={() => window.print()} className="md:self-start print:hidden">
              Imprimir o guardar mi copia
            </Button>
          </Card>
        ) : (
          <ComplaintForm onSent={setSent} />
        )}
        <Card tone="sand" className="print:p-0">
          <LegalNotes />
        </Card>
      </main>
      <SiteFooter />
    </>
  );
}
