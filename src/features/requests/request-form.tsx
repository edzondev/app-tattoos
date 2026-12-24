import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import { z } from "zod";

import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon";

import { Choice } from "./choice";
import { ZONE_LABELS } from "./labels";
import { shrinkPhoto } from "./photo";
import { ZONES } from "./price";
import type { Quote, Zone } from "./price";
import { ColorField, describePrice, DetailField, SizeField } from "./quote-fields";
import { submitRequest } from "./request.functions";
import { requestSchema } from "./request.schema";
import { resetTurnstile, Turnstile } from "./turnstile";

type Errors = Partial<Record<string, Array<string>>>;

const ZONE_ICONS: Record<Zone, IconName> = {
  forearm: "forearm",
  arm: "arm",
  hand: "hand",
  leg: "leg",
  back: "back",
  chest: "chest",
};

const FAILURES = {
  unverified: {
    title: "Un segundo más",
    text: "Estamos comprobando que eres una persona. Espera un momento y envía otra vez.",
  },
  failed: {
    title: "No se pudo enviar",
    text: "Revisa tu internet y envía otra vez. Todo lo que escribiste sigue aquí.",
  },
};

const INPUT =
  "min-h-14 w-full rounded-field border-2 border-ink bg-[#fffdf7] px-[18px] py-3.5 text-lg leading-snug placeholder:text-mute aria-invalid:border-error aria-invalid:bg-error-soft";

const fieldProps = (name: string, errors: Errors) => ({
  id: name,
  name,
  "aria-invalid": Boolean(errors[name]),
  "aria-describedby": errors[name] && `${name}-error`,
});

function FieldError({ name, errors }: { name: string; errors: Errors }) {
  const message = errors[name]?.[0];
  return (
    message && (
      <p id={`${name}-error`} className="text-error mt-1 flex items-center gap-2 font-bold">
        <Icon name="warning" className="size-[22px]" />
        {message}
      </p>
    )
  );
}

function PhotoField({
  coverUp,
  url,
  errors,
  onChange,
}: {
  coverUp: boolean;
  url: string | undefined;
  errors: Errors;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const action = coverUp ? "Elegir la foto" : "Subir una foto de referencia";
  return (
    <div className="flex flex-col items-start gap-2.5">
      {coverUp && <p className="font-bold">Foto del tatuaje que quieres tapar</p>}
      {url && <img src={url} alt="La foto que elegiste" className="max-h-64 rounded-[20px]" />}
      <label className="border-ink has-focus-visible:outline-ink relative inline-flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-full border-2 pr-[22px] pl-[18px] leading-tight font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-3">
        <input
          {...fieldProps("photo", errors)}
          type="file"
          accept="image/*"
          onChange={onChange}
          className="sr-only"
        />
        <Icon name="camera" className="size-6" />
        {url ? "Cambiar la foto" : action}
      </label>
      {coverUp && (
        <p className="text-mute text-[15px]">Con buena luz y de frente. Solo la ve el tatuador.</p>
      )}
      <FieldError name="photo" errors={errors} />
    </div>
  );
}

export function RequestForm({ initialQuote }: { initialQuote: Quote }) {
  const navigate = useNavigate();
  const [quote, setQuote] = useState(initialQuote);
  const [coverUp, setCoverUp] = useState(false);
  const [photo, setPhoto] = useState<{ file: File; url: string }>();
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | keyof typeof FAILURES>("idle");

  const { price, note } = describePrice(quote, coverUp);
  const sending = status === "sending";

  function readForm(form: HTMLFormElement) {
    const data = new FormData(form);
    // Se manda la foto ya reducida, no la original
    data.delete("photo");
    if (photo) {
      data.set("photo", photo.file);
    }
    return { data, result: requestSchema.safeParse(Object.fromEntries(data)) };
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const [file] = event.target.files ?? [];
    if (!file) {
      return;
    }
    // Sin esto, volver a elegir la misma foto no avisa del cambio
    event.target.value = "";
    try {
      const small = await shrinkPhoto(file);
      setPhoto({ file: small, url: URL.createObjectURL(small) });
      setErrors((current) => ({ ...current, photo: undefined }));
    } catch {
      setPhoto(undefined);
      setErrors((current) => ({
        ...current,
        photo: ["No pudimos abrir esa foto. Prueba con otra."],
      }));
    }
  }

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { data, result } = readForm(form);
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      setErrors(fieldErrors);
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
      const token = await submitRequest({ data });
      // `replace`: volver atrás no debe llevar a un formulario ya enviado
      await navigate({ to: "/s/$token", params: { token }, replace: true });
    } catch {
      resetTurnstile();
      setStatus("failed");
    }
  }

  return (
    <form
      noValidate
      onSubmit={send}
      onInput={(event) => {
        // Tras un intento fallido, cada aviso se quita en cuanto se corrige
        if (Object.keys(errors).length > 0) {
          const { result } = readForm(event.currentTarget);
          setErrors(result.success ? {} : z.flattenError(result.error).fieldErrors);
        }
      }}
      className="flex flex-col gap-2.5 md:gap-4 lg:flex-row lg:items-start"
    >
      <div className="flex min-w-0 flex-col gap-2.5 md:gap-4 lg:flex-1">
        <Card>
          <div className="flex flex-col gap-2">
            <label htmlFor="idea" className="font-bold">
              ¿Qué te quieres tatuar?
            </label>
            <textarea
              {...fieldProps("idea", errors)}
              rows={3}
              maxLength={600}
              placeholder="Una rosa con espinas, para mi abuela"
              className={INPUT}
            />
            <FieldError name="idea" errors={errors} />
          </div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
            <input
              type="checkbox"
              name="coverUp"
              value="true"
              checked={coverUp}
              onChange={(event) => {
                setCoverUp(event.target.checked);
                // La referencia no sirve como foto del tatuaje actual, ni al revés
                setPhoto(undefined);
              }}
              className="accent-ink size-6 shrink-0"
            />
            Es para tapar un tatuaje que ya tengo
          </label>
          <PhotoField coverUp={coverUp} url={photo?.url} errors={errors} onChange={choosePhoto} />
        </Card>

        <Card>
          <fieldset>
            <legend className="font-display mb-4 text-[28px] leading-[1.1] uppercase md:text-[34px]">
              ¿En qué parte?
            </legend>
            <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6">
              {ZONES.map((zone) => (
                <Choice
                  key={zone}
                  name="zone"
                  value={zone}
                  aria-describedby={errors.zone && "zone-error"}
                  className="[--cut:#fffdf7] has-checked:[--cut:#111111]"
                >
                  <Icon name={ZONE_ICONS[zone]} className="size-12 md:size-14" />
                  {ZONE_LABELS[zone]}
                </Choice>
              ))}
            </div>
            <FieldError name="zone" errors={errors} />
          </fieldset>
        </Card>

        {!coverUp && (
          <div className="grid gap-2.5 md:grid-cols-2 md:gap-4">
            <Card tone="blue">
              <SizeField quote={quote} onChange={setQuote} />
            </Card>
            <Card className="justify-between">
              <DetailField quote={quote} onChange={setQuote} />
              <ColorField quote={quote} onChange={setQuote} />
            </Card>
          </div>
        )}
      </div>

      <div className="rounded-card overflow-clip md:rounded-[28px] lg:sticky lg:top-4 lg:w-[400px]">
        <div aria-live="polite" className="bg-orange text-ink hidden px-8 pt-7 pb-6 lg:block">
          <p className="text-lg font-semibold">{coverUp ? "Precio" : "Rango estimado"}</p>
          <p className="font-display text-[76px] leading-[1.1] whitespace-nowrap uppercase">
            {price}
          </p>
          <p>{note}</p>
        </div>
        <div className="paper text-ink lg:border-ink flex flex-col gap-4 p-[22px] md:p-8 lg:border-t-3 lg:border-dashed">
          <h2 className="text-[28px] lg:hidden">¿A dónde te escribimos?</h2>
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="font-bold">
              Tu nombre
            </label>
            <input
              {...fieldProps("name", errors)}
              autoComplete="name"
              maxLength={60}
              className={INPUT}
            />
            <FieldError name="name" errors={errors} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="whatsapp" className="font-bold">
              Tu WhatsApp
            </label>
            <div className="flex gap-2">
              <span className="border-ink bg-sand rounded-field flex items-center border-2 px-[18px] text-lg">
                +51
              </span>
              <input
                {...fieldProps("whatsapp", errors)}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="999 999 999"
                className={INPUT}
              />
            </div>
            <FieldError name="whatsapp" errors={errors} />
          </div>
          <div>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-[15px]">
              <input
                type="checkbox"
                {...fieldProps("consent", errors)}
                value="true"
                className="accent-ink size-6 shrink-0"
              />
              <span>
                Tengo 18 años o más y acepto la{" "}
                <Link
                  to="/privacidad"
                  target="_blank"
                  className="font-bold underline underline-offset-4"
                >
                  política de privacidad
                </Link>
                . Mis datos y fotos se guardan fuera del Perú.
              </span>
            </label>
            <FieldError name="consent" errors={errors} />
          </div>
          <Turnstile />
          {(status === "unverified" || status === "failed") && (
            <div ref={(node) => node?.scrollIntoView({ block: "center" })}>
              <Alert title={FAILURES[status].title}>{FAILURES[status].text}</Alert>
            </div>
          )}
          <BrushButton type="submit" disabled={sending} className="max-lg:hidden lg:min-h-[78px]">
            {sending ? "Enviando" : "Enviar mi idea"}
          </BrushButton>
        </div>
      </div>

      <p className="text-ash px-2 text-[15px] lg:hidden">{note}</p>
      <div className="bg-ink border-edge sticky bottom-0 z-10 -mx-2.5 flex items-center justify-between gap-3 border-t-2 px-3 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] md:-mx-6 md:px-6 lg:hidden">
        <p>
          <span className="text-ash block text-[15px]">
            {coverUp ? "Precio" : "Rango estimado"}
          </span>
          <span className="font-display text-[32px] leading-[1.1] whitespace-nowrap uppercase">
            {price}
          </span>
        </p>
        <BrushButton type="submit" disabled={sending} className="px-[34px]">
          {sending ? "Enviando" : "Enviar"}
        </BrushButton>
      </div>
    </form>
  );
}
