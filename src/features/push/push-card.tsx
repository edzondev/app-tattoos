import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";

import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Button } from "@/components/ui/button";

import { savePushSubscription, sendTestPush, vapidKeyQuery } from "./push.functions";
import { pushSubscriptionSchema } from "./push.schema";

type Status = "install" | "unsupported" | "blocked" | "off" | "on";

async function readStatus(): Promise<Status> {
  if (!("serviceWorker" in navigator && "PushManager" in window)) {
    // En iPhone los avisos solo existen con la app en la pantalla de inicio
    return /iPhone|iPad/.test(navigator.userAgent) ? "install" : "unsupported";
  }
  if (Notification.permission === "denied") {
    return "blocked";
  }
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ? "on" : "off";
}

// Si la persona no da permiso, no es un error: la tarjeta le explica cómo activarlo
async function subscribe(vapidPublicKey: string) {
  if ((await Notification.requestPermission()) !== "granted") {
    return;
  }
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: vapidPublicKey,
  });
  await savePushSubscription({ data: pushSubscriptionSchema.parse(subscription.toJSON()) });
}

const HELP: Partial<Record<Status, string>> = {
  install:
    "En iPhone, toca Compartir y luego «Agregar a inicio». Abre Inkyra desde ese ícono y vuelve aquí.",
  unsupported: "Este navegador no recibe avisos. Abre el panel en Chrome.",
  blocked:
    "Bloqueaste los avisos. Toca el candado junto a la dirección, entra a Permisos y activa Notificaciones.",
};

export function PushCard({ onlyIfOff = false }: { onlyIfOff?: boolean }) {
  const { data: vapidPublicKey } = useSuspenseQuery(vapidKeyQuery);
  const { data: status } = useQuery({ queryKey: ["push-status"], queryFn: readStatus });
  const activate = useMutation({ mutationFn: () => subscribe(vapidPublicKey) });
  const test = useMutation({
    mutationFn: async () => {
      // Repite el registro por si el navegador cambió la suscripción desde la última vez
      await subscribe(vapidPublicKey);
      return sendTestPush();
    },
  });

  // En «Hoy» solo estorba si los avisos ya funcionan
  if (onlyIfOff && (!status || status === "on")) {
    return null;
  }

  return (
    <section className="paper rounded-card text-ink flex flex-col gap-4 p-6">
      <h2 className="text-[34px]">Avisos en este celular</h2>
      <p>Te avisamos cuando llega una idea o alguien dice que yapeó.</p>

      {status && HELP[status] && (
        <p className="rounded-field bg-sand p-4 font-semibold">{HELP[status]}</p>
      )}
      {status === "off" && (
        <BrushButton
          onClick={() => activate.mutate()}
          disabled={activate.isPending}
          className="w-full sm:w-auto sm:self-start"
        >
          Activar avisos
        </BrushButton>
      )}
      {status === "on" && (
        <Button onClick={() => test.mutate()} disabled={test.isPending} className="sm:self-start">
          Probar el aviso
        </Button>
      )}

      {(activate.isError || test.isError) && (
        <Alert title="No funcionó">Revisa tu internet y vuelve a intentarlo.</Alert>
      )}
      {test.isSuccess && (
        <p role="status" className="font-semibold">
          {test.data > 0
            ? "Enviado. Bloquea la pantalla y pruébalo otra vez."
            : "No llegó a ningún celular. Espera un minuto y prueba otra vez."}
        </p>
      )}
    </section>
  );
}
