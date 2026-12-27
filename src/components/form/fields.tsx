import type { ComponentProps, ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import { onlyDigits } from "@/lib/schema";

import { useField } from "./context";

export const INPUT =
  "min-h-14 w-full min-w-0 rounded-field border-2 border-ink bg-cream px-[18px] py-3.5 text-lg leading-snug text-ink placeholder:text-mute aria-invalid:border-error aria-invalid:bg-error-soft transition-colors";

export function FieldError() {
  const { error, id } = useField();
  return (
    error && (
      <p id={`${id}-error`} className="appear text-error mt-1 flex items-center gap-2 font-bold">
        <Icon name="warning" className="size-[22px]" />
        {error}
      </p>
    )
  );
}

// Etiqueta arriba, control en medio y aviso abajo
function Labeled({ label, children }: { label: ReactNode; children: ReactNode }) {
  const { id } = useField();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {children}
      <FieldError />
    </div>
  );
}

type Control<T extends "input" | "textarea"> = Omit<ComponentProps<T>, "value" | "onChange">;

export function TextField({
  label,
  prefix,
  ...props
}: Control<"input"> & { label: ReactNode; prefix?: string }) {
  const { value, setValue, props: field } = useField<string>();
  const input = (
    <input
      {...field}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      className={INPUT}
      {...props}
    />
  );
  return (
    <Labeled label={label}>
      {prefix ? (
        <div className="flex gap-2">
          <span className="border-ink bg-sand rounded-field flex items-center border-2 px-[18px] text-lg">
            {prefix}
          </span>
          {input}
        </div>
      ) : (
        input
      )}
    </Labeled>
  );
}

// Número entero. Vacío es `NaN`, no cero: así la validación lo pide.
// `unit` va dentro del campo, con el mismo tamaño de letra: "S/"
export function NumberInput({
  unit,
  className = "",
  ...props
}: Control<"input"> & { unit?: string }) {
  const { value, setValue, props: field } = useField<number>();
  const input = (
    <input
      {...field}
      inputMode="numeric"
      autoComplete="off"
      value={Number.isNaN(value) ? "" : value}
      onChange={(event) => setValue(Number.parseInt(onlyDigits(event.target.value), 10))}
      className={`${INPUT} ${unit ? "pl-[calc(18px+1.05em)]" : ""} ${className}`}
      {...props}
    />
  );
  return unit ? (
    <div className="relative">
      {input}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-5 flex items-center ${className}`}
      >
        {unit}
      </span>
    </div>
  ) : (
    input
  );
}

export function NumberField({
  label,
  ...props
}: ComponentProps<typeof NumberInput> & { label: ReactNode }) {
  return (
    <Labeled label={label}>
      <NumberInput {...props} />
    </Labeled>
  );
}

export function AreaField({ label, ...props }: Control<"textarea"> & { label: ReactNode }) {
  const { value, setValue, props: field } = useField<string>();
  return (
    <Labeled label={label}>
      <textarea
        {...field}
        rows={3}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className={INPUT}
        {...props}
      />
    </Labeled>
  );
}

export function SelectField({
  label,
  options,
  className = "",
}: {
  label: ReactNode;
  className?: string;
  // Valor y su texto
  options: Record<string, string>;
}) {
  const { value, setValue, props } = useField<string>();
  return (
    <Labeled label={label}>
      <select
        {...props}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className={`${INPUT} ${className}`}
      >
        {Object.entries(options).map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </Labeled>
  );
}

export function CheckField({ children }: { children: ReactNode }) {
  const { value, setValue, props } = useField<boolean>();
  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
        <input
          {...props}
          type="checkbox"
          checked={value}
          onChange={(event) => setValue(event.target.checked)}
          className="accent-ink size-6 shrink-0"
        />
        <span>{children}</span>
      </label>
      <FieldError />
    </div>
  );
}
