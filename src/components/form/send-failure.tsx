import { Alert } from "@/components/ui/alert";

// Se desplaza hasta el aviso: en el celular el botón fijo puede dejarlo fuera de la vista
export function SendFailure() {
  return (
    <div ref={(node) => node?.scrollIntoView({ block: "center" })}>
      <Alert title="No se pudo enviar">
        Revisa tu internet y envía otra vez. Todo lo que escribiste sigue aquí.
      </Alert>
    </div>
  );
}
