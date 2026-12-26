import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import oni from "@/assets/oni.webp";
import tiger from "@/assets/tigre.webp";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { BrushLink, Marked } from "@/components/ui/brush";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { formatSoles } from "@/features/requests/labels";
import { DEFAULT_QUOTE } from "@/features/requests/price";
import {
  ColorField,
  describePrice,
  DetailField,
  priceKey,
  SizeField,
} from "@/features/requests/quote-fields";
import { describeBusiness } from "@/features/settings/business";
import { getPublicSettings } from "@/features/settings/settings.functions";
import { WorkGallery } from "@/features/works/work-gallery";
import { getWorks } from "@/features/works/work.functions";
import { SITE_URL } from "@/lib/site";

const TITLE = "Tatuajes en San Juan de Lurigancho con precio al instante | Inkyra";
const DESCRIPTION =
  "Elige el tamaño y el detalle de tu tatuaje y mira cuánto cuesta. El tatuador te confirma el precio y la fecha por WhatsApp. San Juan de Lurigancho, Lima.";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [settings, works] = await Promise.all([getPublicSettings(), getWorks()]);
    return { settings, works };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: SITE_URL },
      ...(loaderData?.settings.listed
        ? [{ "script:ld+json": describeBusiness(loaderData.settings) }]
        : [{ name: "robots", content: "noindex" }]),
    ],
    links: [{ rel: "canonical", href: SITE_URL }],
  }),
  component: Home,
});

type Deposit = { depositPercent: number; depositMin: number };

const perks = ({ depositPercent }: Deposit) =>
  [
    { icon: "calendar", text: "Tú eliges la fecha" },
    { icon: "coins", text: `Separas con ${depositPercent}\u00A0%` },
    { icon: "camera", text: "Manda tu foto" },
  ] as const;

const steps = ({ depositPercent }: Deposit) =>
  [
    {
      icon: "brush",
      tone: "bone",
      title: "Mandas tu idea",
      text: "Escríbela o sube una foto. El rango de precio sale al instante.",
    },
    {
      icon: "phone",
      tone: "blue",
      title: "Recibes tu precio",
      text: "El tatuador lo confirma por WhatsApp y te propone tres fechas.",
    },
    {
      icon: "calendar",
      tone: "orange",
      title: "Separas tu fecha",
      text: `Dejas el ${depositPercent}\u00A0% por Yape o Plin y pagas el resto el día de la cita.`,
    },
  ] as const;

const questions = ({ depositPercent, depositMin }: Deposit) => [
  {
    question: "¿El rango es el precio final?",
    answer: "No. El precio final te lo confirma el tatuador después de ver tu idea.",
  },
  {
    question: "¿Cuánto dejo de adelanto?",
    answer: `El ${depositPercent}\u00A0% del precio, con un mínimo de ${formatSoles(depositMin)}.`,
  },
  {
    question: "¿Puedo cambiar la fecha?",
    answer: "Una vez, gratis, si avisas 48 horas antes.",
  },
];

function Home() {
  const [quote, setQuote] = useState(DEFAULT_QUOTE);
  const { settings, works } = Route.useLoaderData();
  const { price, note } = describePrice(quote, settings.pricing);

  return (
    <>
      <SiteHeader>
        <nav aria-label="Principal" className="flex items-center gap-7 font-semibold">
          <a href="#como" className="nav-link hidden py-3 md:block">
            Cómo funciona
          </a>
          <a href="#donde" className="nav-link py-3">
            Dónde estamos
          </a>
          <Link
            to="/cotizar"
            search={quote}
            className="press bg-bone text-ink hidden min-h-[52px] items-center rounded-full px-6 font-bold md:inline-flex"
          >
            Cotizar
          </Link>
        </nav>
      </SiteHeader>
      <main className="flex flex-col gap-2.5 px-2.5 md:gap-4 md:px-6">
        <Card className="overflow-hidden lg:min-h-[720px] lg:justify-center lg:p-[60px]">
          <div className="relative z-1 flex max-w-[780px] flex-col items-start gap-4 md:gap-7">
            <h1 className="text-[68px] leading-[1.05] md:text-[clamp(64px,10.1vw,146px)]">
              Cotiza tu tatuaje en <Marked>un minuto</Marked>
            </h1>
            <p className="animate-rise max-w-[480px] text-lg [animation-delay:80ms] md:text-[21px]">
              Elige tamaño y detalle y mira el rango al instante. El tatuador te confirma el precio
              y la fecha por WhatsApp.
            </p>
            <BrushLink
              to="/cotizar"
              search={quote}
              className="animate-rise px-14 [animation-delay:160ms] max-md:hidden md:min-h-[80px] md:text-[27px]"
            >
              Ver mi precio
            </BrushLink>
            <ul className="animate-rise hidden flex-wrap gap-2.5 [animation-delay:220ms] md:flex">
              {perks(settings).map(({ icon, text }) => (
                <li
                  key={icon}
                  className="border-ink font-display flex min-h-12 items-center gap-2.5 rounded-[18px] border-2 pr-[18px] pl-3 text-lg uppercase"
                >
                  <Icon name={icon} className="size-[30px]" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <img
            src={tiger}
            alt="Cabeza de tigre en tinta negra sobre un sol naranja"
            width={1000}
            height={1000}
            fetchPriority="high"
            className="animate-settle -mx-8 -mt-4 -mb-10 max-w-none self-center max-lg:w-[min(560px,112%)] lg:absolute lg:top-1/2 lg:-right-28 lg:m-0 lg:w-[min(780px,57%)] lg:-translate-y-1/2"
          />
        </Card>

        <div className="grid gap-2.5 md:gap-4 lg:grid-cols-2">
          <Card tone="blue" className="justify-between">
            <SizeField quote={quote} onChange={setQuote} />
          </Card>
          <Card tone="orange">
            <DetailField quote={quote} onChange={setQuote} />
            <ColorField quote={quote} onChange={setQuote} />
            <div aria-live="polite">
              <p className="font-semibold md:text-lg">Rango estimado</p>
              <p
                key={priceKey(quote)}
                className="appear font-display text-[72px] leading-[1.1] whitespace-nowrap uppercase md:text-[clamp(72px,8vw,118px)]"
              >
                {price}
              </p>
              <p>{note}</p>
            </div>
            <BrushLink
              to="/cotizar"
              search={quote}
              tone="ink"
              className="mt-auto max-md:hidden md:min-h-[76px]"
            >
              Pedir mi cotización
            </BrushLink>
          </Card>
        </div>

        {works.length > 0 && <WorkGallery works={works} />}

        <section
          id="como"
          aria-label="Cómo funciona"
          className="grid scroll-mt-5 gap-2.5 md:gap-4 lg:grid-cols-3"
        >
          {steps(settings).map(({ icon, tone, title, text }) => (
            <Card
              key={title}
              tone={tone}
              className="scroll-rise max-lg:flex-row lg:min-h-[400px] lg:justify-between"
            >
              <Icon name={icon} className="size-16 lg:size-[110px]" />
              <div className="flex flex-col gap-2">
                <h2 className="text-[28px] lg:text-5xl">{title}</h2>
                <p className="lg:max-w-[360px] lg:text-lg">{text}</p>
              </div>
            </Card>
          ))}
        </section>

        <div className="grid gap-2.5 md:gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="text-[34px] md:text-5xl">Antes de que preguntes</h2>
            <dl>
              {questions(settings).map(({ question, answer }) => (
                <div key={question} className="border-ink border-t-2 py-4">
                  <dt className="text-lg font-bold">{question}</dt>
                  <dd className="mt-1">{answer}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card
            id="donde"
            tone="ink"
            className="min-h-[340px] scroll-mt-5 overflow-clip md:min-h-[460px]"
          >
            <h2 className="relative z-1 max-w-[300px] text-[34px] md:text-5xl">
              Estamos en San Juan de Lurigancho
            </h2>
            <p className="relative z-1 text-lg">Lima, Perú</p>
            <img
              src={oni}
              alt=""
              width={900}
              height={900}
              loading="lazy"
              className="scroll-rise absolute -right-20 -bottom-16 w-[min(500px,78%)]"
            />
          </Card>
        </div>
      </main>
      <SiteFooter />
      <div className="bg-ink border-edge sticky bottom-0 z-10 border-t-2 px-3 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
        <BrushLink to="/cotizar" search={quote} className="min-h-[72px] w-full">
          Ver mi precio
        </BrushLink>
      </div>
    </>
  );
}
