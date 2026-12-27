import * as z from "zod/mini";

// Start envía los datos como JSON, que no admite archivos: solo por eso la foto va en un `FormData`
export function toFormData<T extends object>({
  photo,
  ...values
}: T & { photo?: File | undefined }) {
  const form = new FormData();
  form.set("values", JSON.stringify(values));
  if (photo) {
    form.set("photo", photo);
  }
  return form;
}

const valuesSchema = z.record(z.string(), z.unknown());

export function fromFormData<T extends z.ZodMiniType>(schema: T, form: FormData): z.output<T> {
  const values = valuesSchema.parse(JSON.parse(String(form.get("values"))));
  return schema.parse({ ...values, photo: form.get("photo") ?? undefined });
}
