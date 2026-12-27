import { useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SendFailure } from "@/components/form/send-failure";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PhotoField, PhotoPreview } from "@/features/photos/photo-field";
import { SketchField } from "@/features/sketches/sketch-field";
import { useSketches } from "@/features/sketches/use-sketches";
import { TurnstileField } from "@/features/turnstile/turnstile-field";
import { toFormData } from "@/lib/form-data";

import { Choice } from "./choice";
import { STYLE_OPTIONS, ZONE_LABELS } from "./labels";
import { ZONES } from "./price";
import type { Pricing, Quote, Zone } from "./price";
import { ColorField, ROSES, SizeField } from "./quote-fields";
import { describePrice, Price } from "./quote-price";
import { submitRequest } from "./request.functions";
import { requestSchema } from "./request.schema";
import type { RequestDraft } from "./request.schema";

type RequestFormProps = {
  initialQuote: Quote;
  pricing: Pricing;
  sketchesLeft: number;
  // El trabajo de la portada que tocó: "Quiero algo así"
  work: { id: number; zone: Zone } | null;
};

export function RequestForm({ initialQuote, pricing, sketchesLeft, work }: RequestFormProps) {
  const navigate = useNavigate();
  const send = useMutation({
    mutationFn: async (draft: RequestDraft) => {
      const token = await submitRequest({ data: toFormData(draft) });
      // `replace`: volver atrás no debe llevar a un formulario ya enviado
      await navigate({ to: "/s/$token", params: { token }, replace: true });
    },
    onError: () => renewTurnstile(),
  });

  const defaultValues: RequestDraft = {
    idea: "",
    quote: initialQuote,
    zone: work?.zone ?? "",
    coverUp: false,
    photo: undefined,
    workId: work?.id,
    sketch: "",
    name: "",
    whatsapp: "",
    consent: false,
    turnstile: "",
  };
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues,
    validators: { onDynamic: requestSchema },
    onSubmit: ({ value }) => send.mutate(value),
  });
  const renewTurnstile = () => form.setFieldValue("turnstile", "");

  const quote = useStore(form.store, ({ values }) => values.quote);
  const coverUp = useStore(form.store, ({ values }) => values.coverUp);
  const price = describePrice(quote, pricing, coverUp);

  const sketches = useSketches({
    available: sketchesLeft,
    readValues: () => form.state.values,
    onVerified: renewTurnstile,
    // Un cover-up no lleva boceto, aunque lo haya marcado a mitad del dibujo
    onDrawn: (token) => form.setFieldValue("sketch", form.state.values.coverUp ? "" : token),
  });
  // Enviar a mitad del dibujo dejaría fuera el boceto que espera
  const waiting = sketches.drawing && !coverUp;

  return (
    <Form form={form}>
      <div className="quote-grid" data-cover-up={coverUp || undefined}>
        <Card dense className="[grid-area:idea]">
          {work && (
            <div className="flex items-center gap-3">
              <img
                src={`/trabajos/${work.id}`}
                alt="El trabajo que elegiste"
                className="size-14 rounded-xl object-cover [view-transition-name:photo]"
              />
              <p className="font-bold">Quieres algo como este trabajo. Cuéntanos qué cambiarías.</p>
            </div>
          )}
          <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_240px] md:gap-5">
            <form.AppField name="idea">
              {(field) => (
                <field.AreaField
                  label="¿Qué te quieres tatuar?"
                  rows={2}
                  maxLength={600}
                  placeholder="Una rosa con espinas, para mi abuela"
                />
              )}
            </form.AppField>
            <div className="max-md:text-small grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 max-md:leading-tight md:grid-cols-1 md:self-end">
              <form.AppField name="photo">
                {({ state: { value: photo } }) => (
                  <PhotoField className="press border-ink min-h-12 justify-center gap-2 rounded-full border-2 px-4 leading-tight">
                    {photo ? (
                      <PhotoPreview file={photo} className="size-9 rounded-lg object-cover" />
                    ) : (
                      <Icon name="camera" className="size-6" />
                    )}
                    {photo ? "Cambiar foto" : coverUp ? "Foto del tatuaje" : "Subir foto"}
                  </PhotoField>
                )}
              </form.AppField>
              <form.AppField
                name="coverUp"
                // La referencia no sirve como foto del tatuaje actual, ni al revés. Y no lleva boceto
                listeners={{
                  onChange: () => {
                    form.setFieldValue("photo", undefined);
                    form.setFieldValue("sketch", "");
                  },
                }}
              >
                {(field) => (
                  <field.CheckField>
                    Es para tapar un tatuaje<span className="max-md:sr-only"> que ya tengo</span>
                  </field.CheckField>
                )}
              </form.AppField>
            </div>
          </div>
          {coverUp && (
            <p className="text-mute text-small">
              Súbenos una foto del tatuaje que quieres tapar, con buena luz y de frente. Solo la ve
              el tatuador.
            </p>
          )}
        </Card>

        {!coverUp && (
          <>
            <Card dense className="[grid-area:look] max-md:gap-1.5">
              <form.AppField name="quote.detail">
                {(field) => (
                  <field.SelectField
                    label="¿Qué estilo?"
                    options={STYLE_OPTIONS}
                    className="xl:max-2xl:text-small max-md:min-h-11 max-md:py-1.5 xl:max-2xl:px-2.5"
                  />
                )}
              </form.AppField>
              <form.AppField name="quote">
                {({ handleChange }) => <ColorField quote={quote} onChange={handleChange} compact />}
              </form.AppField>
            </Card>
            <form.AppField name="sketch">
              {() => <SketchField example={ROSES[quote.detail]} state={sketches} />}
            </form.AppField>
          </>
        )}

        <Card dense className="[grid-area:zone]">
          <form.AppField name="zone">
            {(field) => (
              <fieldset
                aria-labelledby="zone-title"
                className="grid gap-3 xl:grid-cols-[96px_minmax(0,1fr)] xl:items-center"
              >
                <h2 id="zone-title" className="heading xl:text-[26px]">
                  ¿En qué parte?
                </h2>
                <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6">
                  {ZONES.map((zone) => (
                    <Choice
                      key={zone}
                      name={field.name}
                      checked={field.state.value === zone}
                      onChange={() => field.handleChange(zone)}
                      data-invalid={field.state.meta.isValid ? undefined : true}
                      className="xl:max-2xl:text-small [--cut:var(--color-cream)] has-checked:[--cut:var(--color-ink)]"
                    >
                      <Icon name={zone} className="size-11 xl:size-10" />
                      {ZONE_LABELS[zone]}
                    </Choice>
                  ))}
                </div>
                <div className="empty:hidden xl:col-start-2">
                  <field.FieldError />
                </div>
              </fieldset>
            )}
          </form.AppField>
        </Card>

        {!coverUp && (
          <form.AppField name="quote">
            {({ handleChange }) => (
              <Card dense className="[grid-area:size]">
                <SizeField quote={quote} onChange={handleChange} compact />
              </Card>
            )}
          </form.AppField>
        )}

        <Card tone="orange" dense className="justify-center [grid-area:price] max-xl:hidden">
          <Price {...price} className="text-[clamp(44px,4.3vw,62px)]">
            {price.note}
          </Price>
        </Card>

        <Card dense className="justify-center [grid-area:contact]">
          <h2 className="heading xl:hidden">¿A dónde te escribimos?</h2>
          <div className="grid gap-x-4 gap-y-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_auto] xl:items-center">
            <form.AppField name="name">
              {(field) => <field.TextField label="Tu nombre" autoComplete="name" maxLength={60} />}
            </form.AppField>
            <form.AppField name="whatsapp">
              {(field) => (
                <field.TextField
                  label="Tu WhatsApp"
                  prefix="+51"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="999 999 999"
                />
              )}
            </form.AppField>
            <div className="text-small md:max-xl:col-span-2">
              <form.AppField name="consent">
                {(field) => (
                  <field.CheckField>
                    Tengo 18 años o más y acepto la{" "}
                    <Link
                      to="/privacidad"
                      target="_blank"
                      className="font-bold underline underline-offset-4"
                    >
                      política de privacidad
                    </Link>
                    . Mis datos y fotos se guardan fuera del Perú.
                  </field.CheckField>
                )}
              </form.AppField>
            </div>
            <BrushButton
              type="submit"
              disabled={send.isPending || waiting}
              className="px-[30px] max-xl:hidden"
            >
              {send.isPending ? "Enviando" : waiting ? "Espera tu boceto" : "Enviar mi idea"}
            </BrushButton>
          </div>
          <form.AppField name="turnstile">{() => <TurnstileField />}</form.AppField>
          {send.isError && <SendFailure />}
        </Card>
      </div>

      <p className="text-ash text-small px-2 py-2.5 xl:hidden">{price.note}</p>
      <div className="bottom-bar -mx-2.5 flex items-center justify-between gap-3 md:-mx-6 md:px-6 xl:hidden">
        <Price {...price} className="text-[32px]" />
        <BrushButton type="submit" disabled={send.isPending || waiting} className="px-[34px]">
          {send.isPending ? "Enviando" : waiting ? "Dibujando" : "Enviar"}
        </BrushButton>
      </div>
    </Form>
  );
}
