import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { formatSize, formatSoles, ZONE_LABELS } from "@/features/requests/labels";

import type { readWorks } from "./work.server";

export type Work = Awaited<ReturnType<typeof readWorks>>[number];

export function WorkCaption({ work: { price, zone, cm } }: { work: Work }) {
  return (
    <>
      {price !== null && (
        <strong className="font-display block text-[28px] font-normal">{formatSoles(price)}</strong>
      )}
      <span className="text-ash">
        {ZONE_LABELS[zone]}, {formatSize(cm)}
      </span>
    </>
  );
}

export const workAlt = ({ zone, cm }: Work) =>
  `Tatuaje en ${ZONE_LABELS[zone].toLowerCase()}, ${cm} cm`;

export function WorkGallery({ works }: { works: Array<Work> }) {
  // Solo la foto elegida viaja hasta el formulario
  const [chosen, setChosen] = useState<number>();
  return (
    <section id="trabajos" className="scroll-mt-5 py-6">
      <h2 className="px-2 pb-5 text-[46px] md:text-7xl">
        {works.every(({ price }) => price !== null) ? "Trabajos con su precio" : "Trabajos"}
      </h2>
      {/* En el celular se pasan con el dedo: en filas empujarían lo demás demasiado abajo */}
      <ul className="gap-x-2.5 gap-y-6 max-md:-mx-2.5 max-md:flex max-md:snap-x max-md:scroll-px-2.5 max-md:overflow-x-auto max-md:px-2.5 max-md:pb-2 md:grid md:grid-cols-3 md:gap-x-4 lg:grid-cols-4">
        {works.map((work) => (
          <li
            key={work.id}
            className="flex flex-col gap-2.5 max-md:w-[66%] max-md:shrink-0 max-md:snap-start"
          >
            <img
              src={`/trabajos/${work.id}`}
              alt={workAlt(work)}
              loading="lazy"
              className={`rounded-card bg-coal aspect-4/5 w-full object-cover ${work.id === chosen ? "[view-transition-name:photo]" : ""}`}
            />
            <p className="px-1.5 leading-snug">
              <WorkCaption work={work} />
            </p>
            <Link
              to="/cotizar"
              onClick={() => setChosen(work.id)}
              search={{ trabajo: work.id, cm: work.cm, detail: work.detail }}
              className="press hover:border-orange mt-auto inline-flex min-h-[52px] items-center justify-center rounded-full border-2 px-3 text-center font-bold"
            >
              Quiero algo así
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
