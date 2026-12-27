import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { firstName, formatEstimate } from "@/features/requests/labels";
import { suggestDeposit } from "@/features/requests/price";

import { CaseFailure } from "./case-card";
import { quoteCase } from "./case.functions";
import { quoteSchema } from "./case.schema";
import type { CaseDetail } from "./case.server";
import { quoteMessage } from "./messages";
import { SlotSelect } from "./slot-select";
import { useSaveThenWrite } from "./use-case-action";

// Parte del precio ya cotizado o de la mitad del rango que vio el cliente
function startingPrice({ price, priceMin, priceMax }: CaseDetail) {
  return (
    price ??
    (priceMin === null || priceMax === null
      ? Number.NaN
      : Math.round((priceMin + priceMax) / 20) * 10)
  );
}

export function QuoteForm({ row }: { row: CaseDetail }) {
  const quote = useSaveThenWrite(row.whatsapp);
  const price = startingPrice(row);
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues: {
      id: row.id,
      price,
      deposit: suggestDeposit(price, row.depositRules),
      dates: row.suggestedDates,
    },
    validators: { onDynamic: quoteSchema },
    onSubmit: ({ value }) =>
      quote.mutate({
        save: () => quoteCase({ data: value }),
        text: quoteMessage(row, row.artistName, value.price, value.deposit),
      }),
  });

  return (
    <Form form={form} className="flex flex-col gap-2.5 lg:gap-4">
      <Card tone="orange">
        <form.AppField
          name="price"
          listeners={{
            // El adelanto sigue al precio hasta que el tatuador escribe otro monto
            onChange: ({ value }) => {
              if (!form.getFieldMeta("deposit")?.isDirty) {
                form.setFieldValue("deposit", suggestDeposit(value, row.depositRules), {
                  dontUpdateMeta: true,
                });
              }
            },
          }}
        >
          {(field) => (
            <field.NumberField
              label="Precio final, en soles"
              unit="S/"
              className="font-display text-[58px] leading-[1.2] lg:text-[88px]"
            />
          )}
        </form.AppField>
        <p>
          {firstName(row.name)} vio: {formatEstimate(row)}
        </p>
        <form.AppField name="deposit">
          {(field) => (
            <field.NumberField
              label={`Adelanto, sugerido ${row.depositRules.depositPercent}\u00A0%`}
              unit="S/"
              className="font-display text-[34px] leading-[1.2]"
            />
          )}
        </form.AppField>
      </Card>
      <Card>
        <h2 className="text-[28px]">Fechas que le propones</h2>
        <form.AppField name="dates">
          {(field) => (
            <>
              {field.state.value.map((date, index) => (
                <SlotSelect
                  // El orden es fijo: cada lista es la primera, segunda o tercera fecha
                  key={index}
                  label={`Fecha ${index + 1}`}
                  slots={row.slots}
                  value={date}
                  onChange={(chosen) => field.handleChange(field.state.value.with(index, chosen))}
                />
              ))}
              {field.state.value.length === 0 && (
                <p>No te quedan horas libres en las próximas semanas.</p>
              )}
              <field.FieldError />
            </>
          )}
        </form.AppField>
      </Card>
      <Card>
        <h2 className="text-[28px]">El mensaje que le llega</h2>
        <form.Subscribe selector={({ values }) => values}>
          {(values) => (
            <p className="bg-blue rounded-inner rounded-bl-[4px] px-5 py-4 wrap-anywhere">
              {quoteMessage(row, row.artistName, values.price || 0, values.deposit || 0)}
            </p>
          )}
        </form.Subscribe>
      </Card>
      {quote.isError && <CaseFailure />}
      {/* En el celular tapa las pestañas: mientras cotiza, esta es la única acción */}
      <div className="max-lg:bottom-bar max-lg:z-20 max-lg:-mx-2.5">
        <BrushButton type="submit" disabled={quote.isPending} className="min-h-[72px] w-full">
          {quote.isPending ? "Guardando" : "Enviar por WhatsApp"}
        </BrushButton>
      </div>
    </Form>
  );
}
