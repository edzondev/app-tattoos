import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import snake from "@/assets/serpiente.webp";
import { SiteHeader } from "@/components/site-header";
import { Marked } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  DETAIL_LABELS,
  formatCode,
  formatRange,
  formatSize,
  ZONE_LABELS,
} from "@/features/requests/labels";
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

const STEPS = ["Enviada", "Cotizada", "Adelanto", "Cita"];

function RequestPage() {
  const { id, name, idea, zone, coverUp, cm, detail, color, priceMin, priceMax } =
    Route.useLoaderData();
  const range = priceMin !== null && priceMax !== null ? { min: priceMin, max: priceMax } : null;

  const facts = [
    ["Idea", idea],
    ["Zona", ZONE_LABELS[zone]],
    ...(coverUp ? [["Tipo", "Cover-up"]] : []),
    ...(cm === null ? [] : [["Tamaño", formatSize(cm)]]),
    ...(detail
      ? [["Detalle", `${DETAIL_LABELS[detail]}, ${color ? "a color" : "solo negro"}`]]
      : []),
    ["Rango", formatRange(range)],
  ];

  return (
    <>
      <SiteHeader>
        <span className="text-ash font-bold">{formatCode(id)}</span>
      </SiteHeader>
      <main className="grid gap-2.5 px-2.5 pb-5 md:gap-4 md:px-6 md:pb-10 lg:grid-cols-[3fr_2fr] lg:items-start">
        <Card className="overflow-hidden md:gap-7 md:p-10 lg:min-h-[720px]">
          <ol className="grid grid-cols-4 gap-1.5 text-[15px]">
            {STEPS.map((step, index) => (
              <li
                key={step}
                aria-current={index === 0 ? "step" : undefined}
                className="group flex flex-col gap-2 aria-[current=step]:font-bold"
              >
                <span className="border-ink group-aria-[current=step]:bg-ink h-3 rounded-full border-2" />
                {step}
              </li>
            ))}
          </ol>
          <h1 className="relative z-1 text-[clamp(60px,8.6vw,124px)] leading-[1.05] wrap-anywhere">
            {name.split(" ")[0]}, ya tenemos <Marked>tu idea</Marked>
          </h1>
          <p className="relative z-1 max-w-[400px] text-lg md:text-xl">
            El tatuador la revisa y te escribe por WhatsApp con el precio final y tres fechas.
            Guarda este enlace.
          </p>
          <img
            src={snake}
            alt="Serpiente en tinta negra sobre un sol naranja"
            width={800}
            height={800}
            className="mx-auto -mb-10 w-[340px] max-w-full md:absolute md:-right-20 md:-bottom-8 md:mb-0 md:w-[420px]"
          />
        </Card>
        <Card>
          <h2 className="text-[28px] md:text-[34px]">Lo que nos mandaste</h2>
          <dl>
            {facts.map(([label, value]) => (
              <div
                key={label}
                className="border-ink/15 flex justify-between gap-5 border-t-2 py-3 first:border-t-0"
              >
                <dt>{label}</dt>
                <dd className="min-w-0 text-right font-bold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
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
            className="border-ink inline-flex min-h-14 items-center rounded-full border-2 px-6 font-bold"
          >
            Ir a la portada
          </Link>
        </Card>
      </main>
    </>
  );
}
