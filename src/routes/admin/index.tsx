import { createFileRoute } from "@tanstack/react-router";

import { PushCard } from "@/features/push/push-card";
import { getVapidPublicKey } from "@/features/push/push.functions";

export const Route = createFileRoute("/admin/")({
  loader: () => getVapidPublicKey(),
  component: Today,
});

function Today() {
  const { adminName } = Route.useRouteContext();
  return (
    <>
      <div>
        <h1 className="text-[58px]">Hola, {adminName.split(" ")[0]}</h1>
        <p className="text-ash">Aquí verás las solicitudes. Primero activa los avisos.</p>
      </div>
      <PushCard vapidPublicKey={Route.useLoaderData()} />
    </>
  );
}
