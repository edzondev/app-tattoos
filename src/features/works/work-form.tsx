import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from "react";
import { z } from "zod";

import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Field, FieldError, fieldProps, INPUT } from "@/components/ui/field";
import type { Errors } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { shrinkPhoto } from "@/features/photos/shrink-photo";
import { DETAIL_LABELS, ZONE_LABELS } from "@/features/requests/labels";
import { DETAILS, ZONES } from "@/features/requests/price";
import { useAction } from "@/lib/use-action";

import { addWork } from "./work.functions";
import { workSchema } from "./work.schema";

export function WorkForm() {
  const { run, busy, failed } = useAction();
  const [photo, setPhoto] = useState<{ file: File; url: string }>();
  const [errors, setErrors] = useState<Errors>({});

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const [file] = event.target.files ?? [];
    if (!file) {
      return;
    }
    event.target.value = "";
    try {
      const small = await shrinkPhoto(file);
      setPhoto({ file: small, url: URL.createObjectURL(small) });
      setErrors({});
    } catch {
      setErrors({ photo: ["No pudimos abrir esa foto. Prueba con otra."] });
    }
  }

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    data.delete("photo");
    if (!photo) {
      setErrors({ photo: ["Falta la foto."] });
      return;
    }
    data.set("photo", photo.file);
    const result = workSchema.safeParse(Object.fromEntries(data));
    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setErrors({});
    if (await run(() => addWork({ data }))) {
      form.reset();
      setPhoto(undefined);
    }
  }

  return (
    <Card>
      <h2 className="text-[34px]">Subir un trabajo</h2>
      <form noValidate onSubmit={send} className="flex flex-col gap-4">
        <label className="border-ink has-focus-visible:outline-ink relative flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[22px] border-3 border-dashed bg-[#fffdf7] font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-3">
          <input
            {...fieldProps("photo", errors)}
            type="file"
            accept="image/*"
            onChange={choosePhoto}
            className="sr-only"
          />
          {photo ? (
            <img src={photo.url} alt="La foto que elegiste" className="max-h-[360px]" />
          ) : (
            <Icon name="camera" className="size-[72px]" />
          )}
          <span className="py-2">{photo ? "Cambiar la foto" : "Elegir la foto"}</span>
        </label>
        <FieldError name="photo" errors={errors} />
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-2">
            <label htmlFor="zone" className="font-bold">
              Zona
            </label>
            <select {...fieldProps("zone", errors)} className={INPUT}>
              {ZONES.map((zone) => (
                <option key={zone} value={zone}>
                  {ZONE_LABELS[zone]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="detail" className="font-bold">
              Detalle
            </label>
            <select {...fieldProps("detail", errors)} className={INPUT}>
              {DETAILS.map((detail) => (
                <option key={detail} value={detail}>
                  {DETAIL_LABELS[detail]}
                </option>
              ))}
            </select>
          </div>
          <Field label="Cm" name="cm" errors={errors} inputMode="numeric" />
          <Field label="Cobraste (S/)" name="price" errors={errors} inputMode="numeric" />
        </div>
        {failed && <Alert title="No se subió">Revisa tu internet e intenta otra vez.</Alert>}
        <BrushButton type="submit" disabled={busy}>
          {busy ? "Subiendo" : "Publicar"}
        </BrushButton>
      </form>
    </Card>
  );
}
