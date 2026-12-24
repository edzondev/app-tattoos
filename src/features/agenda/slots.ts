import { addDays, toDate, toDay, weekdayOf } from "@/lib/lima";

type Schedule = { weekdays: Array<number>; hours: Array<string> };

const HORIZON_DAYS = 45;

// Horas libres desde mañana, en orden
export function freeSlots({ weekdays, hours }: Schedule, taken: Array<Date>, now: Date) {
  const busy = new Set(taken.map((date) => date.getTime()));
  const today = toDay(now);
  return Array.from({ length: HORIZON_DAYS }, (_, index) => addDays(today, index + 1))
    .filter((day) => weekdays.includes(weekdayOf(day)))
    .flatMap((day) => hours.map((hour) => toDate(day, hour)))
    .filter((date) => !busy.has(date.getTime()));
}

// Tres fechas para proponer, cada una en un día distinto
export function suggestSlots(free: Array<Date>) {
  const firstOfEachDay = new Map<string, Date>();
  for (const date of free) {
    const day = toDay(date);
    if (!firstOfEachDay.has(day)) {
      firstOfEachDay.set(day, date);
    }
  }
  return [...firstOfEachDay.values()].slice(0, 3);
}
