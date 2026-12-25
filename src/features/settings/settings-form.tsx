import { useState } from "react";
import type { SubmitEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { AreaField, Field, INPUT } from "@/components/ui/field";
import { DETAIL_LABELS } from "@/features/requests/labels";
import { DETAILS, SIZE_LIMITS } from "@/features/requests/price";
import type { Detail } from "@/features/requests/price";
import { WEEKDAYS } from "@/lib/lima";
import { useAction } from "@/lib/use-action";

import { saveSettings } from "./settings.functions";
import { settingsSchema } from "./settings.schema";
import type { Settings } from "./settings.schema";

const MAX_HOURS = 4;
// La semana empieza el lunes
const WEEK = [1, 2, 3, 4, 5, 6, 0];

function readSettingsForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  // Vacío no es cero: `NaN` hace que la validación lo pida
  const number = (name: string) => (text(name) === "" ? Number.NaN : Number(text(name)));
  const row = (detail: Detail) =>
    SIZE_LIMITS.map((_, size) => ({
      min: number(`${detail}-${size}-min`),
      max: number(`${detail}-${size}-max`),
    }));

  return settingsSchema.safeParse({
    pricing: {
      table: { line: row("line"), shade: row("shade"), fill: row("fill") },
      colorPercent: number("colorPercent"),
    },
    depositPercent: number("depositPercent"),
    depositMin: number("depositMin"),
    validDays: number("validDays"),
    weekdays: data.getAll("weekdays").map(Number),
    hours: data.getAll("hours").filter((hour) => hour !== ""),
    payHolder: text("payHolder"),
    payNumber: text("payNumber"),
    artistName: text("artistName"),
    whatsapp: text("whatsapp"),
    address: text("address"),
    cancelPolicy: text("cancelPolicy"),
    reviewUrl: text("reviewUrl"),
    legalName: text("legalName"),
    ruc: text("ruc"),
    legalAddress: text("legalAddress"),
    email: text("email"),
  });
}

const PRICE_INPUT = `${INPUT} min-h-12 px-2 py-2 text-center text-base tabular-nums`;

export function SettingsForm({ settings }: { settings: Settings }) {
  const { run, busy, failed } = useAction();
  const [invalid, setInvalid] = useState<string>();
  const [saved, setSaved] = useState(false);

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const result = readSettingsForm(event.currentTarget);
    setInvalid(result.success ? undefined : result.error.issues[0]?.message);
    if (result.success) {
      setSaved(await run(() => saveSettings({ data: result.data })));
    }
  }

  const number = (name: "depositPercent" | "depositMin" | "validDays", label: string) => (
    <Field label={label} name={name} inputMode="numeric" defaultValue={settings[name]} />
  );

  return (
    <form
      noValidate
      onSubmit={save}
      onInput={() => setSaved(false)}
      className="grid gap-2.5 lg:grid-cols-2 lg:items-start lg:gap-4"
    >
      <Card>
        <h2 className="text-[28px]">Horario</h2>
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
                  name="weekdays"
                  value={weekday}
                  defaultChecked={settings.weekdays.includes(weekday)}
                  className="sr-only"
                />
                {WEEKDAYS[weekday]?.slice(0, 3)}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-bold">Horas en que empieza una cita</legend>
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: MAX_HOURS }, (_, index) => (
              <input
                key={index}
                type="time"
                name="hours"
                aria-label={`Hora ${index + 1}`}
                defaultValue={settings.hours[index]}
                className={INPUT}
              />
            ))}
          </div>
          <p className="text-mute mt-2 text-[15px]">Deja vacías las que no uses.</p>
        </fieldset>
      </Card>

      <Card tone="blue">
        <h2 className="text-[28px]">Yape o Plin</h2>
        <Field label="A nombre de" name="payHolder" defaultValue={settings.payHolder} />
        <Field
          label="Número"
          name="payNumber"
          inputMode="numeric"
          defaultValue={settings.payNumber}
        />
      </Card>

      <Card className="lg:col-span-2">
        <h2 className="text-[28px]">Precios en soles</h2>
        <p>El rango que ve el cliente, de menor a mayor.</p>
        <div className="grid gap-5 lg:grid-cols-3">
          {DETAILS.map((detail) => (
            <fieldset key={detail}>
              <legend className="mb-2 font-bold">{DETAIL_LABELS[detail]}</legend>
              {SIZE_LIMITS.map((limit, size) => {
                const { min, max } = settings.pricing.table[detail][size] ?? { min: 0, max: 0 };
                const label = `${DETAIL_LABELS[detail]}, hasta ${limit} cm`;
                return (
                  <div
                    key={limit}
                    className="border-ink/15 grid grid-cols-[1fr_84px_84px] items-center gap-2 border-t-2 py-2"
                  >
                    <span>Hasta {limit} cm</span>
                    <input
                      name={`${detail}-${size}-min`}
                      aria-label={`${label}, desde`}
                      inputMode="numeric"
                      defaultValue={min}
                      className={PRICE_INPUT}
                    />
                    <input
                      name={`${detail}-${size}-max`}
                      aria-label={`${label}, hasta`}
                      inputMode="numeric"
                      defaultValue={max}
                      className={PRICE_INPUT}
                    />
                  </div>
                );
              })}
            </fieldset>
          ))}
        </div>
      </Card>

      <Card tone="orange">
        <h2 className="text-[28px]">Adelanto y plazo</h2>
        <div className="grid grid-cols-2 items-end gap-3">
          {number("depositPercent", "Adelanto (%)")}
          {number("depositMin", "Mínimo (S/)")}
          {number("validDays", "Vence (días)")}
          <Field
            label="Color suma (%)"
            name="colorPercent"
            inputMode="numeric"
            defaultValue={settings.pricing.colorPercent}
          />
        </div>
        <AreaField
          label="Si el cliente cancela, ¿qué pasa con su adelanto?"
          name="cancelPolicy"
          defaultValue={settings.cancelPolicy}
        />
      </Card>

      <Card>
        <h2 className="text-[28px]">Tus datos</h2>
        <Field
          label="Tu nombre, para firmar los mensajes"
          name="artistName"
          defaultValue={settings.artistName}
        />
        <Field
          label="Tu WhatsApp, para que te escriban"
          name="whatsapp"
          inputMode="numeric"
          defaultValue={settings.whatsapp}
        />
        <Field
          label="Dirección, solo la ve quien ya tiene cita"
          name="address"
          defaultValue={settings.address}
        />
        <Field
          label="Enlace para reseñas de Google"
          name="reviewUrl"
          type="url"
          defaultValue={settings.reviewUrl}
        />
      </Card>

      <Card tone="sand" className="lg:col-span-2">
        <h2 className="text-[28px]">Datos legales</h2>
        <p>
          Todos los ven: van en la política de privacidad y en el Libro de Reclamaciones. Sin ellos
          la web no sale en Google.
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="Nombre legal" name="legalName" defaultValue={settings.legalName} />
          <Field label="RUC" name="ruc" inputMode="numeric" defaultValue={settings.ruc} />
          <Field
            label="Dirección que figura en el RUC"
            name="legalAddress"
            defaultValue={settings.legalAddress}
          />
          <Field
            label="Correo para clientes"
            name="email"
            type="email"
            defaultValue={settings.email}
          />
        </div>
      </Card>

      <div className="flex flex-col gap-3 lg:col-span-2">
        {invalid && <Alert title="Revisa un dato">{invalid}</Alert>}
        {failed && <Alert title="No se guardó">Revisa tu internet e intenta otra vez.</Alert>}
        <BrushButton type="submit" disabled={busy} className="min-h-[72px] lg:self-start lg:px-20">
          {busy ? "Guardando" : "Guardar cambios"}
        </BrushButton>
        <p role="status" className="px-2 font-bold">
          {saved && "Guardado. Vale para las próximas solicitudes."}
        </p>
      </div>
    </form>
  );
}
