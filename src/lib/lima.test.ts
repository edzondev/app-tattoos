import { describe, expect, it } from "vitest";

import { formatAgo, formatDateTime, formatShortDay, mondayOf, toDate, toDay } from "./lima";

describe("fechas en hora de Lima", () => {
  it("una noche en Lima sigue siendo el mismo día aunque en UTC ya sea mañana", () => {
    expect(toDay(new Date("2027-01-10T02:00:00Z"))).toBe("2027-01-09");
  });

  it("escribe la fecha y la hora", () => {
    const date = toDate("2027-01-09", "15:00");
    expect(date.toISOString()).toBe("2027-01-09T20:00:00.000Z");
    expect(formatDateTime(date).replaceAll("\u00A0", " ")).toBe("sábado 9 de enero, 3:00 p. m.");
    expect(formatShortDay("2027-01-09")).toBe("sáb 9 ene");
  });

  it.each([
    ["2027-01-04", "lunes"],
    ["2027-01-09", "sábado"],
    ["2027-01-10", "domingo"],
  ])("%s (%s) es de la semana del lunes 4", (day) => {
    expect(mondayOf(day)).toBe("2027-01-04");
  });

  it.each([
    [12, "hace 12 min"],
    [120, "hace 2 h"],
    [26 * 60, "ayer"],
    [73 * 60, "hace 3 días"],
  ])("hace %i minutos: %s", (minutes, text) => {
    const now = new Date("2027-01-09T20:00:00Z");
    expect(formatAgo(new Date(now.getTime() - minutes * 60_000), now)).toBe(text);
  });
});
