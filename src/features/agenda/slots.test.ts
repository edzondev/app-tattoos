import { expect, it } from "vitest";

import { toDate, toDay } from "@/lib/lima";

import { freeSlots, suggestSlots } from "./slots";

// Sábado 9 de enero de 2027. Atiende martes y sábado
const now = toDate("2027-01-09", "09:00");
const schedule = { weekdays: [2, 6], hours: ["10:00", "15:00"] };

it("ofrece desde mañana, solo en días de atención y sin las horas tomadas", () => {
  const slots = freeSlots(schedule, [toDate("2027-01-12", "10:00")], now);
  expect(slots.slice(0, 2)).toEqual([toDate("2027-01-12", "15:00"), toDate("2027-01-16", "10:00")]);
});

it("propone tres fechas en días distintos", () => {
  expect(suggestSlots(freeSlots(schedule, [], now)).map(toDay)).toEqual([
    "2027-01-12",
    "2027-01-16",
    "2027-01-19",
  ]);
});

it("sin horario no propone nada", () => {
  expect(freeSlots({ weekdays: [], hours: [] }, [], now)).toEqual([]);
});
