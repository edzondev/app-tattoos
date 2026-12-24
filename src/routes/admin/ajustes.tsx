import { createFileRoute, useRouter } from "@tanstack/react-router";

import { AdminHeading } from "@/components/admin-heading";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/auth-client";
import { PushCard } from "@/features/push/push-card";
import { getVapidPublicKey } from "@/features/push/push.functions";
import { SettingsForm } from "@/features/settings/settings-form";
import { getSettings } from "@/features/settings/settings.functions";

export const Route = createFileRoute("/admin/ajustes")({
  loader: async () => {
    const [settings, vapidPublicKey] = await Promise.all([getSettings(), getVapidPublicKey()]);
    return { settings, vapidPublicKey };
  },
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, vapidPublicKey } = Route.useLoaderData();
  const { adminName } = Route.useRouteContext();
  const router = useRouter();

  async function leave() {
    await authClient.signOut();
    await router.invalidate();
  }

  return (
    <>
      <AdminHeading title="Ajustes">Valen para las próximas solicitudes</AdminHeading>
      <SettingsForm settings={settings} />
      <PushCard vapidPublicKey={vapidPublicKey} />
      <div className="flex items-center justify-between gap-4 px-2 py-2">
        <p className="text-ash">Entraste como {adminName}</p>
        <Button kind="line" onClick={leave}>
          Salir
        </Button>
      </div>
    </>
  );
}
