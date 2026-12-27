import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import * as z from "zod/mini";

import { AdminHeading } from "@/components/admin-heading";
import { ButtonLink } from "@/components/ui/button";
import { weekQuery } from "@/features/agenda/agenda.functions";
import { daySchema } from "@/features/agenda/agenda.schema";
import type { AgendaDay } from "@/features/agenda/agenda.server";
import { DayColumn, timeOf } from "@/features/agenda/day-column";
import { addDays, dayParts, formatDay, mondayOf, toDay } from "@/lib/lima";

export const Route = createFileRoute("/admin/agenda")({
  validateSearch: z.object({ dia: z.catch(z.optional(daySchema), undefined) }),
  // Se pide por semana: cambiar de día dentro de ella no vuelve al servidor
  loaderDeps: ({ search: { dia } }) => ({ monday: mondayOf(dia ?? toDay(new Date())) }),
  loader: ({ context, deps: { monday } }) => context.queryClient.ensureQueryData(weekQuery(monday)),
  component: Agenda,
});

const LEGEND = [
  { color: "bg-orange", text: "Confirmada" },
  { color: "bg-bone", text: "Falta ver su Yape" },
  { color: "bg-blue", text: "La anotaste tú" },
  { color: "bg-coal", text: "No atiendes" },
];

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function summary({ slots, blocked, works }: AgendaDay) {
  const free = slots.filter(({ client, label }) => !client && !label).length;
  const taken = slots.length - free;
  if (blocked || (!works && taken === 0)) {
    return taken > 0 ? `Cerrado, con ${plural(taken, "cita", "citas")}` : "No atiendes este día";
  }
  return `${plural(taken, "cita", "citas")}, ${plural(free, "hora libre", "horas libres")}`;
}

function Agenda() {
  const { dia } = Route.useSearch();
  const { monday } = Route.useLoaderDeps();
  const { data } = useSuspenseQuery(weekQuery(monday));
  const { today, days } = data;
  const selected = dia ?? today;
  const current = days.find(({ date }) => date === selected);
  // Las filas de la semana: cada hora queda a la misma altura en todos los días
  const times = [...new Set(days.flatMap(({ slots }) => slots.map(timeOf)))].toSorted();

  return (
    <>
      <AdminHeading title={formatDay(selected)}>{current && summary(current)}</AdminHeading>
      <div className="flex gap-2 max-lg:*:flex-1">
        <ButtonLink
          to="/admin/agenda"
          search={{ dia: addDays(selected, -7) }}
          kind="line"
          aria-label="Semana anterior"
        >
          Anterior
        </ButtonLink>
        <ButtonLink
          to="/admin/agenda"
          search={{ dia: addDays(selected, 7) }}
          kind="line"
          aria-label="Semana siguiente"
        >
          Siguiente
        </ButtonLink>
      </div>
      {/* En el celular se ve un día; en la computadora, la semana entera */}
      <div className="grid grid-cols-7 gap-1.5 lg:gap-2.5">
        {days.map((day) => {
          const { weekday, number, month } = dayParts(day.date);
          const isSelected = day.date === selected;
          return (
            <Link
              key={day.date}
              to="/admin/agenda"
              search={{ dia: day.date }}
              aria-current={isSelected ? "date" : undefined}
              className={`flex min-h-[78px] flex-col items-center justify-center rounded-2xl border-2 text-sm font-semibold capitalize ${
                isSelected
                  ? "border-orange bg-orange text-ink"
                  : day.works && !day.blocked
                    ? "border-edge"
                    : "border-edge bg-coal text-ash"
              }`}
            >
              {day.date === today ? "Hoy" : weekday.slice(0, 3)}{" "}
              <span className="font-display text-[28px] leading-[1.2]">{number}</span>
              <span className="sr-only"> de {month}</span>
            </Link>
          );
        })}
      </div>
      <div className="lg:grid lg:grid-cols-7 lg:gap-2.5">
        {days.map((day) => (
          <DayColumn
            key={day.date}
            day={day}
            past={day.date < today}
            times={times}
            className={day.date === selected ? "" : "max-lg:hidden"}
          />
        ))}
      </div>
      <ul className="flex gap-6 px-2 max-lg:hidden">
        {LEGEND.map(({ color, text }) => (
          <li key={text} className="flex items-center gap-2.5">
            <span className={`size-5 rounded-md ${color}`} />
            {text}
          </li>
        ))}
      </ul>
    </>
  );
}
