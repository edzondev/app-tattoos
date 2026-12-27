import { useMutation } from "@tanstack/react-query";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SendFailure } from "@/components/form/send-failure";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Choice } from "@/features/requests/choice";
import { TurnstileField } from "@/features/turnstile/turnstile-field";

import { submitComplaint } from "./complaint.functions";
import { complaintSchema, KINDS } from "./complaint.schema";
import type { ComplaintDraft } from "./complaint.schema";
import type { Complaint } from "./complaint.server";
import { ITEM_LABELS, KIND_LABELS } from "./labels";

const KIND_NOTES = { claim: "Por el tatuaje o el servicio", grievance: "Por la atención" };

const EMPTY: ComplaintDraft = {
  name: "",
  document: "",
  address: "",
  phone: "",
  email: "",
  guardian: "",
  item: "service",
  amount: "",
  description: "",
  kind: "",
  detail: "",
  demand: "",
  confirmed: false,
  turnstile: "",
};

export function ComplaintForm({ onSent }: { onSent: (complaint: Complaint) => void }) {
  const send = useMutation({
    mutationFn: (draft: ComplaintDraft) => submitComplaint({ data: draft }),
    onSuccess: onSent,
    // El comprobante sirve una vez: vaciarlo pide otro
    onError: () => form.setFieldValue("turnstile", ""),
  });
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues: EMPTY,
    validators: { onDynamic: complaintSchema },
    onSubmit: ({ value }) => send.mutate(value),
  });

  return (
    <Form form={form} className="flex flex-col gap-2.5 md:gap-4">
      <Card>
        <h2 className="text-[28px]">Tus datos</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <form.AppField name="name">
            {(field) => <field.TextField label="Nombre completo" autoComplete="name" />}
          </form.AppField>
          <form.AppField name="document">
            {(field) => <field.TextField label="DNI o carné de extranjería" />}
          </form.AppField>
          <form.AppField name="address">
            {(field) => <field.TextField label="Dirección" autoComplete="street-address" />}
          </form.AppField>
          <form.AppField name="phone">
            {(field) => <field.TextField label="Teléfono" type="tel" autoComplete="tel" />}
          </form.AppField>
          <form.AppField name="email">
            {(field) => (
              <field.TextField
                label="Correo, ahí te respondemos"
                type="email"
                autoComplete="email"
              />
            )}
          </form.AppField>
          <form.AppField name="guardian">
            {(field) => <field.TextField label="Tu padre o madre, si eres menor de edad" />}
          </form.AppField>
        </div>
      </Card>
      <Card>
        <h2 className="text-[28px]">Qué contrataste</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <form.AppField name="item">
            {(field) => <field.SelectField label="Servicio o producto" options={ITEM_LABELS} />}
          </form.AppField>
          <form.AppField name="amount">
            {(field) => (
              <field.TextField label="Monto que reclamas en soles, si hay" inputMode="decimal" />
            )}
          </form.AppField>
        </div>
        <form.AppField name="description">
          {(field) => (
            <field.TextField label="Descripción" placeholder="Tatuaje en el antebrazo, INK-1024" />
          )}
        </form.AppField>
      </Card>
      <Card>
        <h2 className="text-[28px]">Qué pasó</h2>
        <form.AppField name="kind">
          {(field) => (
            <fieldset>
              <legend className="mb-2 font-bold">¿Es un reclamo o una queja?</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {KINDS.map((kind) => (
                  <Choice
                    key={kind}
                    name={field.name}
                    checked={field.state.value === kind}
                    onChange={() => field.handleChange(kind)}
                    data-invalid={field.state.meta.isValid ? undefined : true}
                  >
                    {KIND_LABELS[kind]}
                    <span className="text-small text-center font-normal">{KIND_NOTES[kind]}</span>
                  </Choice>
                ))}
              </div>
              <field.FieldError />
            </fieldset>
          )}
        </form.AppField>
        <form.AppField name="detail">
          {(field) => <field.AreaField label="Detalle" maxLength={2000} rows={5} />}
        </form.AppField>
        <form.AppField name="demand">
          {(field) => <field.AreaField label="Qué pides" maxLength={1000} />}
        </form.AppField>
        <form.AppField name="confirmed">
          {(field) => (
            <field.CheckField>
              Estoy de acuerdo con lo que escribí. Vale como mi firma.
            </field.CheckField>
          )}
        </form.AppField>
        <form.AppField name="turnstile">{() => <TurnstileField />}</form.AppField>
        {send.isError && <SendFailure />}
        <BrushButton
          type="submit"
          disabled={send.isPending}
          className="min-h-[72px] md:self-start md:px-16"
        >
          {send.isPending ? "Enviando" : "Registrar"}
        </BrushButton>
      </Card>
    </Form>
  );
}
