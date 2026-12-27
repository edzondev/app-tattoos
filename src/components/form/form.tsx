import { createFormHook, revalidateLogic } from "@tanstack/react-form";
import { useHydrated } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { fieldContext, formContext } from "./context";
import {
  AreaField,
  CheckField,
  FieldError,
  NumberField,
  NumberInput,
  SelectField,
  TextField,
} from "./fields";

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    AreaField,
    CheckField,
    FieldError,
    NumberField,
    NumberInput,
    SelectField,
    TextField,
  },
  formComponents: {},
});

// Igual en todos los formularios: avisa al enviar y, desde ahí, cada aviso se quita al corregirlo
export const FORM_OPTIONS = {
  validationLogic: revalidateLogic(),
  // Lleva al primer campo con aviso, una vez pintado
  onSubmitInvalid: () => {
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus();
    });
  },
};

type FormProps = Omit<ComponentProps<"form">, "form" | "onSubmit"> & {
  form: { handleSubmit: () => Promise<void> };
};

// Con internet lento, lo que se escriba antes de que cargue React se perdería al enviar:
// hasta entonces no acepta toques
export function Form({ form, ...props }: FormProps) {
  const ready = useHydrated();
  return (
    <form
      noValidate
      inert={!ready}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      {...props}
    />
  );
}
