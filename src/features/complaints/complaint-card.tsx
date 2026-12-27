import { useMutation } from "@tanstack/react-query";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SaveFailure } from "@/components/ui/alert";
import { Button, ButtonAnchor } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Provider } from "@/features/settings/settings.schema";
import { formatDay } from "@/lib/lima";

import { ComplaintSheet } from "./complaint-sheet";
import { respondComplaint } from "./complaint.functions";
import { answerSchema } from "./complaint.schema";
import type { Complaint } from "./complaint.server";
import { answerMailUrl } from "./labels";

type Props = { row: Complaint; provider: Provider };

export function ComplaintCard({ row, provider }: Props) {
  return (
    <Card>
      <ComplaintSheet row={row} provider={provider} />
      {row.answeredAt ? (
        <ButtonAnchor kind="line" href={answerMailUrl(row, row.response ?? "", provider)}>
          Abrir el correo otra vez
        </ButtonAnchor>
      ) : (
        <AnswerForm row={row} provider={provider} />
      )}
    </Card>
  );
}

function AnswerForm({ row, provider }: Props) {
  const answer = useMutation({
    mutationFn: async (data: { id: number; response: string }) => {
      await respondComplaint({ data });
      // Recién guardada se abre el correo: si falla, no sale una respuesta sin registrar
      window.location.assign(answerMailUrl(row, data.response, provider));
    },
  });
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues: { id: row.id, response: "" },
    validators: { onDynamic: answerSchema },
    onSubmit: ({ value }) => answer.mutate(value),
  });

  return (
    <Form form={form} className="flex flex-col gap-3">
      <p className="font-bold">Responde hasta el {formatDay(row.deadline)}.</p>
      <form.AppField name="response">
        {(field) => (
          <field.AreaField
            label="Tu respuesta. Si no aceptas el pedido, explica por qué"
            maxLength={2000}
            rows={5}
          />
        )}
      </form.AppField>
      {answer.isError && (
        <SaveFailure hint="Si sigue igual, recarga la página: puede que ya lo respondieras." />
      )}
      <Button type="submit" disabled={answer.isPending}>
        {answer.isPending ? "Guardando" : "Guardar y enviar por correo"}
      </Button>
    </Form>
  );
}
