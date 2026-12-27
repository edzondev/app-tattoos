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
import { TurnstileField } from "@/features/turnstile/turnstile-field";
import { toFormData } from "@/lib/form-data";

import { Choice } from "./choice";
import { ZONE_LABELS } from "./labels";
import { ZONES } from "./price";
import type { Pricing, Quote, Zone } from "./price";
import { ColorField, DetailField, SizeField } from "./quote-fields";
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

  return (
    <Form form={form} className="flex flex-col gap-2.5 md:gap-4 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-col gap-2.5 md:gap-4 lg:flex-1">
        <Card>
          {work && (
            <div className="flex items-center gap-4">
              <img
                src={`/trabajos/${work.id}`}
                alt="El trabajo que elegiste"
                className="rounded-inner size-24 object-cover [view-transition-name:photo]"
              />
              <p className="font-bold">Quieres algo como este trabajo. Cuéntanos qué cambiarías.</p>
            </div>
          )}
          <form.AppField name="idea">
            {(field) => (
              <field.AreaField
                label="¿Qué te quieres tatuar?"
                maxLength={600}
                placeholder="Una rosa con espinas, para mi abuela"
              />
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
            {(field) => <field.CheckField>Es para tapar un tatuaje que ya tengo</field.CheckField>}
          </form.AppField>
          <form.AppField name="photo">
            {({ state: { value: photo } }) => (
              <div className="flex flex-col items-start gap-2.5">
                {coverUp && <p className="font-bold">Foto del tatuaje que quieres tapar</p>}
                {photo && <PhotoPreview file={photo} className="rounded-inner max-h-64" />}
                <PhotoField className="press border-ink min-h-[52px] w-fit gap-2.5 rounded-full border-2 pr-[22px] pl-[18px] leading-tight">
                  <Icon name="camera" className="size-6" />
                  {photo
                    ? "Cambiar la foto"
                    : coverUp
                      ? "Elegir la foto"
                      : "Subir una foto de referencia"}
                </PhotoField>
                {coverUp && (
                  <p className="text-mute text-small">
                    Con buena luz y de frente. Solo la ve el tatuador.
                  </p>
                )}
              </div>
            )}
          </form.AppField>
        </Card>

        <Card>
          <form.AppField name="zone">
            {(field) => (
              <fieldset>
                <legend className="heading mb-4">¿En qué parte?</legend>
                <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6">
                  {ZONES.map((zone) => (
                    <Choice
                      key={zone}
                      name={field.name}
                      checked={field.state.value === zone}
                      onChange={() => field.handleChange(zone)}
                      data-invalid={field.state.meta.isValid ? undefined : true}
                      className="[--cut:var(--color-cream)] has-checked:[--cut:var(--color-ink)]"
                    >
                      <Icon name={zone} className="size-12 md:size-14" />
                      {ZONE_LABELS[zone]}
                    </Choice>
                  ))}
                </div>
                <field.FieldError />
              </fieldset>
            )}
          </form.AppField>
        </Card>

        {!coverUp && (
          <>
            <form.AppField name="quote">
              {({ handleChange }) => (
                <div className="appear grid gap-2.5 md:grid-cols-2 md:gap-4">
                  <Card tone="blue">
                    <SizeField quote={quote} onChange={handleChange} />
                  </Card>
                  <Card className="justify-between">
                    <DetailField quote={quote} onChange={handleChange} />
                    <ColorField quote={quote} onChange={handleChange} />
                  </Card>
                </div>
              )}
            </form.AppField>
            <form.AppField name="sketch">
              {() => (
                <SketchField
                  available={sketchesLeft}
                  readValues={() => form.state.values}
                  onVerified={renewTurnstile}
                />
              )}
            </form.AppField>
          </>
        )}
      </div>

      <div className="rounded-card overflow-clip md:rounded-[28px] lg:sticky lg:top-4 lg:w-[400px]">
        <Price {...price} className="bg-orange text-ink px-8 pt-7 pb-6 text-[76px] max-lg:hidden">
          {price.note}
        </Price>
        <div className="paper text-ink lg:border-ink flex flex-col gap-4 p-[22px] md:p-8 lg:border-t-3 lg:border-dashed">
          <h2 className="text-[28px] lg:hidden">¿A dónde te escribimos?</h2>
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
          <form.AppField name="turnstile">{() => <TurnstileField />}</form.AppField>
          {send.isError && <SendFailure />}
          <BrushButton
            type="submit"
            disabled={send.isPending}
            className="max-lg:hidden lg:min-h-[78px]"
          >
            {send.isPending ? "Enviando" : "Enviar mi idea"}
          </BrushButton>
        </div>
      </div>

      <p className="text-ash text-small px-2 lg:hidden">{price.note}</p>
      <div className="bottom-bar -mx-2.5 flex items-center justify-between gap-3 md:-mx-6 md:px-6 lg:hidden">
        <Price {...price} className="text-[32px]" />
        <BrushButton type="submit" disabled={send.isPending} className="px-[34px]">
          {send.isPending ? "Enviando" : "Enviar"}
        </BrushButton>
      </div>
    </Form>
  );
}
