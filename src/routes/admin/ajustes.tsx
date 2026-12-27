import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";

import { AdminHeading } from "@/components/admin-heading";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/auth-client";
import { PushCard } from "@/features/push/push-card";
import { vapidKeyQuery } from "@/features/push/push.functions";
import { SettingsForm } from "@/features/settings/settings-form";
import { settingsQuery } from "@/features/settings/settings.functions";

export const Route = createFileRoute("/admin/ajustes")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(vapidKeyQuery),
    ]),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { adminName } = Route.useRouteContext();
  const router = useRouter();
  const queryClient = useQueryClient();

  async function leave() {
    await authClient.signOut();
    // Lo privado no se queda en la memoria del celular
    queryClient.clear();
    await router.invalidate();
  }

  return (
    <>
      <AdminHeading title="Ajustes">Valen para las próximas solicitudes</AdminHeading>
      <SettingsForm settings={settings} />
      <PushCard />
      <div className="flex items-center justify-between gap-4 px-2 py-2">
        <p className="text-ash">Entraste como {adminName}</p>
        <Button kind="line" onClick={leave}>
          Salir
        </Button>
      </div>
    </>
  );
}
