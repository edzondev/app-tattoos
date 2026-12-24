import { useState } from "react";
import type { SubmitEvent } from "react";
import { z } from "zod";

import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Field, FieldError, INPUT } from "@/components/ui/field";
import type { Errors } from "@/components/ui/field";
import { describeRequest, firstName } from "@/features/requests/labels";
import { suggestDeposit } from "@/features/requests/price";
import { formatShortDay, formatTime, toDay } from "@/lib/lima";

import { CaseFailure } from "./case-card";
import { quoteCase } from "./case.functions";
import { quoteSchema } from "./case.schema";
import type { CaseDetail } from "./case.server";
import { quoteMessage } from "./messages";
import { useSaveThenWrite } from "./use-case-action";

const digits = (value: string) => value.replaceAll(/\D/g, "").slice(0, 5);

// Parte del precio ya cotizado o de la mitad del rango que vio el cliente
function startingPrice({ price, priceMin, priceMax }: CaseDetail) {
  if (price !== null) {
    return String(price);
  }
  return priceMin === null || priceMax === null
    ? ""
    : String(Math.round((priceMin + priceMax) / 20) * 10);
}

export function SlotSelect({
  slots,
  value,
  onChange,
  label,
}: {
  slots: Array<Date>;
  value: Date | undefined;
  onChange: (date: Date) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value?.getTime()}
      onChange={(event) => onChange(new Date(Number(event.target.value)))}
      className={`${INPUT} cursor-pointer font-bold`}
    >
      {slots.map((slot) => (
        <option key={slot.getTime()} value={slot.getTime()}>
          {formatShortDay(toDay(slot))}, {formatTime(slot)}
        </option>
      ))}
    </select>
  );
}

export function QuoteForm({ row }: { row: CaseDetail }) {
  const { save, busy, failed } = useSaveThenWrite();
  const [priceText, setPrice] = useState(startingPrice(row));
  const [depositText, setDeposit] = useState<string>();
  const [dates, setDates] = useState(row.suggestedDates);
  const [errors, setErrors] = useState<Errors>({});

  const price = Number(priceText);
  // Sigue al precio hasta que el tatuador escribe otro monto
  const depositShown =
    depositText ?? (price > 0 ? String(suggestDeposit(price, row.depositRules)) : "");
  const deposit = Number(depositShown);
  const range = describeRequest(row).at(-1)?.[1];
  const message = quoteMessage(row, row.artistName, price, deposit);

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = quoteSchema.safeParse({ id: row.id, price, deposit, dates });
    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setErrors({});
    await save(() => quoteCase({ data: result.data }), { number: row.whatsapp, text: message });
  }

  return (
    <form noValidate onSubmit={send} className="flex flex-col gap-2.5 lg:gap-4">
      <Card tone="orange">
        <Field
          label="Precio final, en soles"
          name="price"
          errors={errors}
          inputMode="numeric"
          autoComplete="off"
          value={priceText}
          onChange={(event) => setPrice(digits(event.target.value))}
          className="font-display text-[58px] leading-[1.2] lg:text-[88px]"
        />
        <p>
          {firstName(row.name)} vio: {range}
        </p>
        <Field
          label={`Adelanto, sugerido ${row.depositRules.depositPercent}\u00A0%`}
          name="deposit"
          errors={errors}
          inputMode="numeric"
          autoComplete="off"
          value={depositShown}
          onChange={(event) => setDeposit(digits(event.target.value))}
          className="font-display text-[34px] leading-[1.2]"
        />
      </Card>
      <Card>
        <h2 className="text-[28px]">Fechas que le propones</h2>
        {dates.map((date, index) => (
          <SlotSelect
            // El orden es fijo: cada lista es la primera, segunda o tercera fecha
            key={index}
            label={`Fecha ${index + 1}`}
            slots={row.slots}
            value={date}
            onChange={(chosen) => setDates(dates.with(index, chosen))}
          />
        ))}
        {dates.length === 0 && <p>No te quedan horas libres en las próximas semanas.</p>}
        <FieldError name="dates" errors={errors} />
      </Card>
      <Card>
        <h2 className="text-[28px]">El mensaje que le llega</h2>
        <p className="bg-blue rounded-[20px] rounded-bl-[4px] px-5 py-4 wrap-anywhere">{message}</p>
      </Card>
      {failed && <CaseFailure />}
      <BrushButton type="submit" disabled={busy} className="min-h-[72px] w-full">
        {busy ? "Guardando" : "Enviar por WhatsApp"}
      </BrushButton>
    </form>
  );
}
