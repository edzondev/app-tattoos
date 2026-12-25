import { Alert } from "@/components/ui/alert";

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

export type SendStatus = "idle" | "sending" | keyof typeof FAILURES;

export function SendFailure({ status }: { status: SendStatus }) {
  if (status === "idle" || status === "sending") {
    return null;
  }
  return (
    <div ref={(node) => node?.scrollIntoView({ block: "center" })}>
      <Alert title={FAILURES[status].title}>{FAILURES[status].text}</Alert>
    </div>
  );
}
