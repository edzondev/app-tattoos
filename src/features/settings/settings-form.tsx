import { useMutation } from "@tanstack/react-query";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SaveFailure } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { DETAIL_LABELS } from "@/features/requests/labels";
import { DETAILS, SIZE_LIMITS } from "@/features/requests/price";
import { WEEKDAYS } from "@/lib/lima";

import { saveSettings } from "./settings.functions";
import { settingsSchema } from "./settings.schema";
import type { Settings, SettingsDraft } from "./settings.schema";

// Cuántas citas caben en un día
const HOURS = [0, 1, 2, 3];
// Las tres filas de cada tabla de precios
const SIZES = [0, 1, 2] as const;
// La semana empieza el lunes
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export function SettingsForm({ settings }: { settings: Settings }) {
  const save = useMutation({
    mutationFn: (data: SettingsDraft) => saveSettings({ data }),
  });
  const defaultValues: SettingsDraft = {
    ...settings,
    hours: HOURS.map((index) => settings.hours[index] ?? ""),
  };
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues,
    validators: { onDynamic: settingsSchema },
    // Quita «Guardado» apenas se vuelve a tocar algo
    listeners: { onChange: () => save.reset() },
    onSubmit: ({ value }) => save.mutate(value),
  });

  return (
    <Form form={form} className="grid gap-2.5 lg:grid-cols-2 lg:items-start lg:gap-4">
      <Card>
        <h2 className="text-[28px]">Horario</h2>
        <form.AppField name="weekdays">
          {({ name, state: { value: weekdays }, handleChange }) => (
            <fieldset>
              <legend className="mb-2 font-bold">Días que atiendes</legend>
              <div className="grid grid-cols-4 gap-2">
                {WEEK.map((weekday) => (
                  <label
                    key={weekday}
                    className="border-ink has-checked:bg-ink has-checked:text-bone has-focus-visible:outline-ink relative flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 font-bold capitalize has-focus-visible:outline-3 has-focus-visible:outline-offset-3"
                  >
                    <input
                      type="checkbox"
                      name={name}
                      checked={weekdays.includes(weekday)}
                      onChange={(event) =>
                        handleChange(
                          event.target.checked
                            ? [...weekdays, weekday]
                            : weekdays.filter((day) => day !== weekday),
                        )
                      }
                      className="sr-only"
                    />
                    {WEEKDAYS[weekday]?.slice(0, 3)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </form.AppField>
        <fieldset>
          <legend className="mb-2 font-bold">Horas en que empieza una cita</legend>
          <div className="grid grid-cols-2 gap-2">
            {HOURS.map((index) => (
              <form.AppField key={index} name={`hours[${index}]`}>
                {(field) => (
                  <field.TextField
                    type="time"
                    label={<span className="sr-only">Hora {index + 1}</span>}
                  />
                )}
              </form.AppField>
            ))}
          </div>
          <p className="text-mute text-small mt-2">Deja vacías las que no uses.</p>
        </fieldset>
      </Card>

      <Card tone="blue">
        <h2 className="text-[28px]">Yape o Plin</h2>
        <form.AppField name="payHolder">
          {(field) => <field.TextField label="A nombre de" />}
        </form.AppField>
        <form.AppField name="payNumber">
          {(field) => <field.TextField label="Número" inputMode="numeric" />}
        </form.AppField>
      </Card>

      <Card className="lg:col-span-2">
        <h2 className="text-[28px]">Precios en soles</h2>
        <p>El rango que ve el cliente, de menor a mayor.</p>
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-x-10">
          {DETAILS.map((detail) => (
            <fieldset key={detail}>
              <legend className="mb-2 font-bold">{DETAIL_LABELS[detail]}</legend>
              {SIZES.map((size) => (
                <div
                  key={size}
                  className="border-ink/15 grid grid-cols-[1fr_84px_84px] items-center gap-2 border-t-2 py-2"
                >
                  <span>Hasta {SIZE_LIMITS[size]} cm</span>
                  {(["min", "max"] as const).map((end) => (
                    <form.AppField key={end} name={`pricing.table.${detail}[${size}].${end}`}>
                      {(field) => (
                        <>
                          <field.NumberInput
                            aria-label={`${DETAIL_LABELS[detail]}, hasta ${SIZE_LIMITS[size]} cm, ${end === "min" ? "desde" : "hasta"}`}
                            className="min-h-12 px-2 py-2 text-center text-base tabular-nums"
                          />
                          <div className="order-last col-span-3 empty:hidden">
                            <field.FieldError />
                          </div>
                        </>
                      )}
                    </form.AppField>
                  ))}
                </div>
              ))}
            </fieldset>
          ))}
        </div>
      </Card>

      <Card tone="orange">
        <h2 className="text-[28px]">Adelanto y plazo</h2>
        <div className="grid grid-cols-2 items-end gap-3">
          <form.AppField name="depositPercent">
            {(field) => <field.NumberField label="Adelanto (%)" />}
          </form.AppField>
          <form.AppField name="depositMin">
            {(field) => <field.NumberField label="Mínimo (S/)" />}
          </form.AppField>
          <form.AppField name="validDays">
            {(field) => <field.NumberField label="Vence (días)" />}
          </form.AppField>
          <form.AppField name="pricing.colorPercent">
            {(field) => <field.NumberField label="Color suma (%)" />}
          </form.AppField>
        </div>
        <form.AppField name="cancelPolicy">
          {(field) => (
            <field.AreaField
              label="Si el cliente cambia la fecha o cancela, ¿qué pasa? Sale en la web"
              placeholder="Escribe hasta cuándo puede avisar y qué pasa con su adelanto"
            />
          )}
        </form.AppField>
      </Card>

      <Card>
        <h2 className="text-[28px]">Tus datos</h2>
        <form.AppField name="artistName">
          {(field) => <field.TextField label="Tu nombre, para firmar los mensajes" />}
        </form.AppField>
        <form.AppField name="whatsapp">
          {(field) => (
            <field.TextField label="Tu WhatsApp, para que te escriban" inputMode="numeric" />
          )}
        </form.AppField>
        <form.AppField name="address">
          {(field) => <field.TextField label="Dirección, solo la ve quien ya tiene cita" />}
        </form.AppField>
        <form.AppField name="reviewUrl">
          {(field) => <field.TextField label="Enlace para reseñas de Google" type="url" />}
        </form.AppField>
      </Card>

      <Card tone="sand" className="lg:col-span-2">
        <h2 className="text-[28px]">Datos legales</h2>
        <p>
          Todos los ven: van en la política de privacidad y en el Libro de Reclamaciones. Sin ellos
          la web no sale en Google.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <form.AppField name="legalName">
            {(field) => <field.TextField label="Nombre legal" />}
          </form.AppField>
          <form.AppField name="ruc">
            {(field) => <field.TextField label="RUC" inputMode="numeric" />}
          </form.AppField>
          <form.AppField name="legalAddress">
            {(field) => <field.TextField label="Dirección que figura en el RUC" />}
          </form.AppField>
          <form.AppField name="email">
            {(field) => <field.TextField label="Correo para clientes" type="email" />}
          </form.AppField>
        </div>
      </Card>

      <div className="flex flex-col gap-3 lg:col-span-2">
        {save.isError && <SaveFailure />}
        <BrushButton
          type="submit"
          disabled={save.isPending}
          className="min-h-[72px] lg:self-start lg:px-20"
        >
          {save.isPending ? "Guardando" : "Guardar cambios"}
        </BrushButton>
        <p role="status" className="px-2 font-bold">
          {save.isSuccess && "Guardado. Vale para las próximas solicitudes."}
        </p>
      </div>
    </Form>
  );
}
