import { useMutation } from "@tanstack/react-query";

import { Form, FORM_OPTIONS, useAppForm } from "@/components/form/form";
import { SaveFailure } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PhotoField, PhotoPreview } from "@/features/photos/photo-field";
import { DETAIL_LABELS, ZONE_LABELS } from "@/features/requests/labels";
import { toFormData } from "@/lib/form-data";

import { addWork } from "./work.functions";
import { workSchema } from "./work.schema";
import type { WorkDraft } from "./work.schema";

const EMPTY: WorkDraft = {
  photo: undefined,
  zone: "forearm",
  detail: "line",
  cm: Number.NaN,
  price: Number.NaN,
};

export function WorkForm() {
  const add = useMutation({
    mutationFn: (work: WorkDraft) => addWork({ data: toFormData(work) }),
    onSuccess: () => form.reset(),
  });
  const form = useAppForm({
    ...FORM_OPTIONS,
    defaultValues: EMPTY,
    validators: { onDynamic: workSchema },
    onSubmit: ({ value }) => add.mutate(value),
  });

  return (
    <Card>
      <h2 className="text-[34px]">Subir un trabajo</h2>
      <Form form={form} className="flex flex-col gap-4">
        <form.AppField name="photo">
          {({ state: { value: photo } }) => (
            <PhotoField className="border-ink bg-cream rounded-inner min-h-[200px] flex-col justify-center gap-2.5 overflow-hidden border-3 border-dashed">
              {photo ? (
                <PhotoPreview file={photo} className="max-h-[360px]" />
              ) : (
                <Icon name="camera" className="size-[72px]" />
              )}
              <span className="py-2">{photo ? "Cambiar la foto" : "Elegir la foto"}</span>
            </PhotoField>
          )}
        </form.AppField>
        <div className="grid grid-cols-2 gap-2.5">
          <form.AppField name="zone">
            {(field) => <field.SelectField label="Zona" options={ZONE_LABELS} />}
          </form.AppField>
          <form.AppField name="detail">
            {(field) => <field.SelectField label="Estilo" options={DETAIL_LABELS} />}
          </form.AppField>
          <form.AppField name="cm">{(field) => <field.NumberField label="Cm" />}</form.AppField>
          <form.AppField name="price">
            {(field) => <field.NumberField label="Cobraste, opcional" unit="S/" />}
          </form.AppField>
        </div>
        {add.isError && <SaveFailure />}
        <BrushButton type="submit" disabled={add.isPending}>
          {add.isPending ? "Subiendo" : "Publicar"}
        </BrushButton>
      </Form>
    </Card>
  );
}
