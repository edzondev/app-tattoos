import { createFileRoute, Link } from "@tanstack/react-router";

import { SiteHeader } from "@/components/site-header";
import { DEFAULT_QUOTE } from "@/features/requests/price";
import { RequestForm } from "@/features/requests/request-form";
import { quoteSearchSchema } from "@/features/requests/request.schema";
import { getPublicSettings } from "@/features/settings/settings.functions";
import { getSketchesLeft } from "@/features/sketches/sketch.functions";
import { getWork } from "@/features/works/work.functions";

export const Route = createFileRoute("/cotizar")({
  validateSearch: quoteSearchSchema,
  loaderDeps: ({ search: { trabajo } }) => ({ trabajo }),
  loader: async ({ deps: { trabajo } }) => {
    const [settings, sketchesLeft, work] = await Promise.all([
      getPublicSettings(),
      getSketchesLeft(),
      trabajo ? getWork({ data: trabajo }) : null,
    ]);
    return { pricing: settings.pricing, sketchesLeft, work };
  },
  head: () => ({
    meta: [{ title: "Cotiza tu tatuaje, Inkyra" }, { name: "robots", content: "noindex" }],
  }),
  component: QuotePage,
});

function QuotePage() {
  const { pricing, sketchesLeft, work } = Route.useLoaderData();
  const {
    cm = DEFAULT_QUOTE.cm,
    detail = DEFAULT_QUOTE.detail,
    color = DEFAULT_QUOTE.color,
  } = Route.useSearch();
  return (
    <>
      <SiteHeader>
        <Link to="/" className="py-3 font-bold underline decoration-2 underline-offset-4">
          Volver
        </Link>
      </SiteHeader>
      <main className="px-2.5 md:px-6 lg:pb-14">
        <h1 className="px-2 pt-1.5 pb-4 text-[46px] md:px-5 md:pt-3 md:pb-8 md:text-[92px]">
          Cuéntanos tu idea
        </h1>
        <RequestForm
          initialQuote={{ cm, detail, color }}
          pricing={pricing}
          sketchesLeft={sketchesLeft}
          work={work}
        />
      </main>
    </>
  );
}
