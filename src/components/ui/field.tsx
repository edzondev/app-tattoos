import type { ComponentProps, ReactNode } from "react";

import { Icon } from "./icon";

export type Errors = Partial<Record<string, Array<string>>>;

export const INPUT =
  "min-h-14 w-full min-w-0 rounded-field border-2 border-ink bg-[#fffdf7] px-[18px] py-3.5 text-lg leading-snug text-ink placeholder:text-mute aria-invalid:border-error aria-invalid:bg-error-soft transition-colors";

export const fieldProps = (name: string, errors: Errors) => ({
  id: name,
  name,
  "aria-invalid": Boolean(errors[name]),
  "aria-describedby": errors[name] && `${name}-error`,
});

export function FieldError({ name, errors }: { name: string; errors: Errors }) {
  const message = errors[name]?.[0];
  return (
    message && (
      <p id={`${name}-error`} className="appear text-error mt-1 flex items-center gap-2 font-bold">
        <Icon name="warning" className="size-[22px]" />
        {message}
      </p>
    )
  );
}

export function Field({
  label,
  name,
  errors = {},
  className = "",
  ...props
}: Omit<ComponentProps<"input">, "id" | "name"> & {
  label: ReactNode;
  name: string;
  errors?: Errors;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={name} className="font-bold">
        {label}
      </label>
      <input {...fieldProps(name, errors)} className={`${INPUT} ${className}`} {...props} />
      <FieldError name={name} errors={errors} />
    </div>
  );
}

export function AreaField({
  label,
  name,
  errors = {},
  ...props
}: Omit<ComponentProps<"textarea">, "id" | "name" | "className"> & {
  label: ReactNode;
  name: string;
  errors?: Errors;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={name} className="font-bold">
        {label}
      </label>
      <textarea {...fieldProps(name, errors)} rows={3} className={INPUT} {...props} />
      <FieldError name={name} errors={errors} />
    </div>
  );
}
