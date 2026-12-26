import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { formatCode } from "@/features/requests/labels";
import { RequestStatus } from "@/features/requests/request-status";
import { getRequest } from "@/features/requests/request.functions";

export const Route = createFileRoute("/s/$token")({
  loader: async ({ params }) => {
    const found = await getRequest({ data: params.token });
    if (!found) {
      throw notFound();
    }
    return found;
  },
  // Página personal: no se guarda en cachés ni aparece en buscadores
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({
    meta: [{ title: "Tu solicitud, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: RequestPage,
  notFoundComponent: BrokenLink,
});

function RequestPage() {
  const request = Route.useLoaderData();
  const { token } = Route.useParams();
  return (
    <>
      <SiteHeader>
        <span className="text-ash font-bold">{formatCode(request.id)}</span>
      </SiteHeader>
      <main className="*:animate-rise grid gap-2.5 px-2.5 pb-5 *:min-w-0 *:nth-2:[animation-delay:90ms] md:gap-4 md:px-6 md:pb-10 lg:grid-cols-[3fr_2fr] lg:items-start">
        <RequestStatus request={request} token={token} />
      </main>
    </>
  );
}

function BrokenLink() {
  return (
    <>
      <SiteHeader />
      <main className="px-2.5 md:px-6">
        <Card className="mx-auto max-w-2xl items-start">
          <Icon name="broken-link" className="size-[150px]" />
          <h1 className="text-[56px]">Este enlace no abre</h1>
          <p className="text-lg">
            Revisa que esté completo. Si lo perdiste, manda tu idea otra vez.
          </p>
          <Link
            to="/"
            className="press border-ink inline-flex min-h-14 items-center rounded-full border-2 px-6 font-bold"
          >
            Ir a la portada
          </Link>
        </Card>
      </main>
    </>
  );
}
