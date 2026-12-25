import type { SubmitEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button, ButtonAnchor } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AreaField } from "@/components/ui/field";
import type { Provider } from "@/features/settings/settings.schema";
import { formatDay } from "@/lib/lima";
import { useAction } from "@/lib/use-action";

import { ComplaintSheet } from "./complaint-sheet";
import { respondComplaint } from "./complaint.functions";
import type { Complaint } from "./complaint.server";
import { answerMailUrl } from "./labels";

export function ComplaintCard({ row, provider }: { row: Complaint; provider: Provider }) {
  const { run, busy, failed } = useAction();

  async function answer(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = String(new FormData(event.currentTarget).get(`response-${row.id}`));
    if (await run(() => respondComplaint({ data: { id: row.id, response } }))) {
      window.location.assign(answerMailUrl(row, response, provider));
    }
  }

  return (
    <Card>
      <ComplaintSheet row={row} provider={provider} />
      {row.answeredAt ? (
        <ButtonAnchor kind="line" href={answerMailUrl(row, row.response ?? "", provider)}>
          Abrir el correo otra vez
        </ButtonAnchor>
      ) : (
        <form onSubmit={answer} className="flex flex-col gap-3">
          <p className="font-bold">Responde hasta el {formatDay(row.deadline)}.</p>
          <AreaField
            label="Tu respuesta. Si no aceptas el pedido, explica por qué"
            name={`response-${row.id}`}
            required
            minLength={3}
            maxLength={2000}
            rows={5}
          />
          {failed && (
            <Alert title="No se guardó">
              Revisa tu internet. Si sigue igual, recarga la página: puede que ya lo respondieras.
            </Alert>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Guardando" : "Guardar y enviar por correo"}
          </Button>
        </form>
      )}
    </Card>
  );
}
