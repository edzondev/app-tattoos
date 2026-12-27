import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { SiteHeader } from "@/components/site-header";
import { DEFAULT_QUOTE } from "@/features/requests/price";
import { RequestForm } from "@/features/requests/request-form";
import { quoteSearchSchema } from "@/features/requests/request.schema";
import { publicSettingsQuery } from "@/features/settings/settings.functions";
import { sketchesLeftQuery } from "@/features/sketches/sketch.functions";
import { workQuery } from "@/features/works/work.functions";

export const Route = createFileRoute("/cotizar")({
  validateSearch: quoteSearchSchema,
  loaderDeps: ({ search: { trabajo } }) => ({ trabajo }),
  loader: async ({ context: { queryClient }, deps: { trabajo } }) => {
    const [work] = await Promise.all([
      trabajo ? queryClient.ensureQueryData(workQuery(trabajo)) : null,
      queryClient.ensureQueryData(publicSettingsQuery),
      queryClient.ensureQueryData(sketchesLeftQuery),
    ]);
    return { work };
  },
  head: () => ({
    meta: [{ title: "Cotiza tu tatuaje, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: QuotePage,
});

function QuotePage() {
  const { work } = Route.useLoaderData();
  const { data: settings } = useSuspenseQuery(publicSettingsQuery);
  const { data: sketchesLeft } = useSuspenseQuery(sketchesLeftQuery);
  const {
    cm = DEFAULT_QUOTE.cm,
    detail = DEFAULT_QUOTE.detail,
    color = DEFAULT_QUOTE.color,
  } = Route.useSearch();
  return (
    <>
      <SiteHeader title="Cuéntanos tu idea">
        <Link
          to="/"
          className="justify-self-end py-3 font-bold underline decoration-2 underline-offset-4"
        >
          Volver
        </Link>
      </SiteHeader>
      <main className="px-2.5 md:px-6 xl:pb-6">
        <RequestForm
          initialQuote={{ cm, detail, color }}
          pricing={settings.pricing}
          sketchesLeft={sketchesLeft}
          work={work}
        />
      </main>
    </>
  );
}
