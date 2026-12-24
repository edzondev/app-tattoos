import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { BrushButton } from "@/components/ui/brush";
import { Button } from "@/components/ui/button";

import { savePushSubscription, sendTestPush } from "./push.functions";
import { pushSubscriptionSchema } from "./push.schema";

type Status = "checking" | "install" | "unsupported" | "blocked" | "off" | "on";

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

async function subscribe(vapidPublicKey: string): Promise<Status> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return permission === "denied" ? "blocked" : "off";
  }

  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: vapidPublicKey,
  });
  await savePushSubscription({ data: pushSubscriptionSchema.parse(subscription.toJSON()) });
  return "on";
}

const HELP: Partial<Record<Status, string>> = {
  install:
    "En iPhone, toca Compartir y luego «Agregar a inicio». Abre Inkyra desde ese ícono y vuelve aquí.",
  unsupported: "Este navegador no recibe avisos. Abre el panel en Chrome.",
  blocked:
    "Bloqueaste los avisos. Toca el candado junto a la dirección, entra a Permisos y activa Notificaciones.",
};

export function PushCard({
  vapidPublicKey,
  onlyIfOff = false,
}: {
  vapidPublicKey: string;
  onlyIfOff?: boolean;
}) {
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [delivered, setDelivered] = useState<number>();

  useEffect(() => {
    void readStatus().then(setStatus);
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  const activate = () => run(async () => setStatus(await subscribe(vapidPublicKey)));
  const test = () =>
    run(async () => {
      // Repite el registro por si el navegador cambió la suscripción desde la última vez
      setStatus(await subscribe(vapidPublicKey));
      setDelivered(await sendTestPush());
    });

  // En «Hoy» solo estorba si los avisos ya funcionan
  if (onlyIfOff && (status === "checking" || status === "on")) {
    return null;
  }

  return (
    <section className="paper rounded-card text-ink flex flex-col gap-4 p-6">
      <h2 className="text-[34px]">Avisos en este celular</h2>
      <p>Te avisamos cuando llega una idea o alguien dice que yapeó.</p>

      {HELP[status] && <p className="rounded-field bg-sand p-4 font-semibold">{HELP[status]}</p>}
      {status === "off" && (
        <BrushButton onClick={activate} disabled={busy} className="w-full sm:w-auto sm:self-start">
          Activar avisos
        </BrushButton>
      )}
      {status === "on" && (
        <Button onClick={test} disabled={busy} className="sm:self-start">
          Probar el aviso
        </Button>
      )}

      {failed && <Alert title="No funcionó">Revisa tu internet y vuelve a intentarlo.</Alert>}
      {delivered !== undefined && !failed && (
        <p role="status" className="font-semibold">
          {delivered > 0
            ? "Enviado. Bloquea la pantalla y pruébalo otra vez."
            : "No llegó a ningún celular. Espera un minuto y prueba otra vez."}
        </p>
      )}
    </section>
  );
}
