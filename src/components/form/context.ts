import { createFormHookContexts, useStore } from "@tanstack/react-form";

export const { fieldContext, formContext, useFieldContext } = createFormHookContexts();

// Los avisos los escribe Zod, pero el contexto de TanStack Form pierde su tipo
const readMessage = (error: unknown) =>
  typeof error === "object" && error !== null && "message" in error
    ? String(error.message)
    : undefined;

// Lo que necesita todo campo: su valor, cómo cambiarlo, su aviso y los atributos que los unen
export function useField<T>() {
  const field = useFieldContext<T>();
  const id = `${field.form.formId}-${field.name}`;
  const value = useStore(field.store, (state) => state.value);
  const error = useStore(field.store, (state) => readMessage(state.meta.errors[0]));
  return {
    value,
    setValue: field.handleChange,
    error,
    id,
    props: {
      id,
      name: field.name,
      "aria-invalid": error !== undefined,
      "aria-describedby": error && `${id}-error`,
    },
  };
}
