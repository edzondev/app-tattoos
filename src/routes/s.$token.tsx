import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { SiteHeader } from "@/components/site-header";
import { ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { formatCode } from "@/features/requests/labels";
import { requestQuery } from "@/features/requests/request.functions";
import { RequestStatus } from "@/features/requests/status/request-status";
import { publicSettingsQuery } from "@/features/settings/settings.functions";
import { whatsappUrl } from "@/lib/whatsapp";

export const Route = createFileRoute("/s/$token")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(requestQuery(params.token)),
  // Página personal: no se guarda en cachés ni aparece en buscadores
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({
    meta: [{ title: "Tu solicitud, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: RequestPage,
  notFoundComponent: BrokenLink,
});

function RequestPage() {
  const { token } = Route.useParams();
  const { data: request } = useSuspenseQuery(requestQuery(token));
  return (
    <>
      <SiteHeader>
        <span className="text-ash font-bold">
          <span className="max-md:hidden">Solicitud </span>
          {formatCode(request.id)}
        </span>
      </SiteHeader>
      <main className="*:animate-rise grid gap-2.5 px-2.5 pb-5 *:min-w-0 *:nth-2:[animation-delay:90ms] md:gap-4 md:px-6 md:pb-10 lg:grid-cols-[3fr_2fr] lg:items-start">
        <RequestStatus request={request} token={token} />
      </main>
    </>
  );
}

function BrokenLink() {
  const { data: settings } = useSuspenseQuery(publicSettingsQuery);
  return (
    <>
      <SiteHeader />
      <main className="px-2.5 md:px-6">
        <Card className="mx-auto max-w-2xl items-start">
          <Icon name="broken-link" className="size-[150px]" />
          <h1 className="text-[56px]">Este enlace no abre</h1>
          <p className="text-lg">
            Revisa que esté completo.
            {settings.whatsapp && " Si lo perdiste, escríbenos y te lo mandamos otra vez."}
          </p>
          {settings.whatsapp && (
            <ButtonAnchor
              href={whatsappUrl(
                settings.whatsapp,
                "Hola, perdí el enlace de mi solicitud. ¿Me lo mandas otra vez?",
              )}
              target="_blank"
              rel="noreferrer"
            >
              Pedir mi enlace por WhatsApp
            </ButtonAnchor>
          )}
          <ButtonLink to="/" kind="line">
            Ir a la portada
          </ButtonLink>
        </Card>
      </main>
    </>
  );
}
