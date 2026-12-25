import { useState } from "react";
import type { SubmitEvent } from "react";
import { z } from "zod";

import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { AreaField, Field, FieldError, fieldProps, INPUT } from "@/components/ui/field";
import type { Errors } from "@/components/ui/field";
import { Choice } from "@/features/requests/choice";
import { SendFailure } from "@/features/requests/send-failure";
import type { SendStatus } from "@/features/requests/send-failure";
import { resetTurnstile, Turnstile } from "@/features/requests/turnstile";

import { submitComplaint } from "./complaint.functions";
import { complaintSchema, ITEMS, KINDS } from "./complaint.schema";
import type { Complaint } from "./complaint.server";
import { ITEM_LABELS, KIND_LABELS } from "./labels";

const KIND_NOTES = { claim: "Por el tatuaje o el servicio", grievance: "Por la atención" };

export function ComplaintForm({ onSent }: { onSent: (complaint: Complaint) => void }) {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<SendStatus>("idle");

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = complaintSchema.safeParse(Object.fromEntries(data));
    setErrors(result.success ? {} : z.flattenError(result.error).fieldErrors);
    if (!result.success) {
      setStatus("idle");
      const [first] = result.error.issues;
      form.querySelector<HTMLElement>(`[name="${String(first?.path[0])}"]`)?.focus();
      return;
    }
    if (!result.data["cf-turnstile-response"]) {
      setStatus("unverified");
      return;
    }
    setStatus("sending");
    try {
      onSent(await submitComplaint({ data }));
    } catch {
      resetTurnstile();
      setStatus("failed");
    }
  }

  return (
    <form noValidate onSubmit={send} className="flex flex-col gap-2.5 md:gap-4">
      <Card>
        <h2 className="text-[28px]">Tus datos</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nombre completo" name="name" errors={errors} autoComplete="name" />
          <Field label="DNI o carné de extranjería" name="document" errors={errors} />
          <Field label="Dirección" name="address" errors={errors} autoComplete="street-address" />
          <Field label="Teléfono" name="phone" errors={errors} type="tel" autoComplete="tel" />
          <Field
            label="Correo, ahí te respondemos"
            name="email"
            errors={errors}
            type="email"
            autoComplete="email"
          />
          <Field label="Tu padre o madre, si eres menor de edad" name="guardian" errors={errors} />
        </div>
      </Card>
      <Card>
        <h2 className="text-[28px]">Qué contrataste</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="item" className="font-bold">
              Servicio o producto
            </label>
            <select {...fieldProps("item", errors)} className={INPUT}>
              {ITEMS.map((item) => (
                <option key={item} value={item}>
                  {ITEM_LABELS[item]}
                </option>
              ))}
            </select>
          </div>
          <Field
            label="Monto que reclamas en soles, si hay"
            name="amount"
            errors={errors}
            inputMode="decimal"
          />
        </div>
        <Field
          label="Descripción"
          name="description"
          errors={errors}
          placeholder="Tatuaje en el antebrazo, INK-1024"
        />
      </Card>
      <Card>
        <h2 className="text-[28px]">Qué pasó</h2>
        <fieldset>
          <legend className="mb-2 font-bold">¿Es un reclamo o una queja?</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {KINDS.map((kind) => (
              <Choice
                key={kind}
                name="kind"
                value={kind}
                aria-describedby={errors.kind && "kind-error"}
              >
                {KIND_LABELS[kind]}
                <span className="text-center text-[15px] font-normal">{KIND_NOTES[kind]}</span>
              </Choice>
            ))}
          </div>
          <FieldError name="kind" errors={errors} />
        </fieldset>
        <AreaField label="Detalle" name="detail" errors={errors} maxLength={2000} rows={5} />
        <AreaField label="Qué pides" name="demand" errors={errors} maxLength={1000} />
        <div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
            <input
              type="checkbox"
              {...fieldProps("confirmed", errors)}
              value="true"
              className="accent-ink size-6 shrink-0"
            />
            Estoy de acuerdo con lo que escribí. Vale como mi firma.
          </label>
          <FieldError name="confirmed" errors={errors} />
        </div>
        <Turnstile />
        <SendFailure status={status} />
        <BrushButton
          type="submit"
          disabled={status === "sending"}
          className="min-h-[72px] md:self-start md:px-16"
        >
          {status === "sending" ? "Enviando" : "Registrar"}
        </BrushButton>
      </Card>
    </form>
  );
}
