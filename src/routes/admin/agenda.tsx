import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import * as z from "zod/mini";

import { AdminHeading } from "@/components/admin-heading";
import { ButtonLink } from "@/components/ui/button";
import { weekQuery } from "@/features/agenda/agenda.functions";
import { daySchema } from "@/features/agenda/agenda.schema";
import type { AgendaDay } from "@/features/agenda/agenda.server";
import { DayColumn } from "@/features/agenda/day-column";
import { addDays, dayParts, formatDay } from "@/lib/lima";

export const Route = createFileRoute("/admin/agenda")({
  validateSearch: z.object({ dia: z.catch(z.optional(daySchema), undefined) }),
  loaderDeps: ({ search: { dia } }) => ({ dia }),
  loader: ({ context, deps: { dia } }) => context.queryClient.ensureQueryData(weekQuery(dia)),
  component: Agenda,
});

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
  const { data } = useSuspenseQuery(weekQuery(dia));
  const { today, selected, days } = data;
  const current = days.find(({ date }) => date === selected);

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
          const { weekday, number } = dayParts(day.date);
          const isSelected = day.date === selected;
          return (
            <Link
              key={day.date}
              to="/admin/agenda"
              search={{ dia: day.date }}
              aria-current={isSelected ? "date" : undefined}
              aria-label={formatDay(day.date)}
              className={`flex min-h-[78px] flex-col items-center justify-center rounded-2xl border-2 text-sm font-semibold capitalize ${
                isSelected
                  ? "border-orange bg-orange text-ink"
                  : day.works && !day.blocked
                    ? "border-edge"
                    : "border-edge bg-coal text-ash"
              }`}
            >
              {day.date === today ? "Hoy" : weekday.slice(0, 3)}
              <span className="font-display text-[28px] leading-[1.2]">{number}</span>
            </Link>
          );
        })}
        {days.map((day) => (
          <div
            key={day.date}
            className={
              day.date === selected ? "max-lg:col-span-7 max-lg:pt-2" : "min-w-0 max-lg:hidden"
            }
          >
            <DayColumn day={day} past={day.date < today} />
          </div>
        ))}
      </div>
    </>
  );
}
