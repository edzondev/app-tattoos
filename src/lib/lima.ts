// Lima no cambia de hora: siempre UTC-5. Los textos se arman aquí y no con `Intl`
// para que servidor y celular escriban exactamente lo mismo.
// Un día se representa como "2027-01-09" y una hora como "15:00"

export const DAY_MS = 86_400_000;
const OFFSET_MS = 5 * 3_600_000;

export const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export const toDay = (date: Date) =>
  new Date(date.getTime() - OFFSET_MS).toISOString().slice(0, 10);

// "15:00", al revés que `toDate`
export const toHour = (date: Date) =>
  new Date(date.getTime() - OFFSET_MS).toISOString().slice(11, 16);

export const toDate = (day: string, hour: string) => new Date(`${day}T${hour}:00-05:00`);

export const addDays = (day: string, amount: number) =>
  new Date(Date.parse(day) + amount * DAY_MS).toISOString().slice(0, 10);

// Días hábiles sin restar feriados: la fecha sale igual o antes que la legal, nunca después
export function addWorkdays(day: string, amount: number) {
  let result = day;
  for (let left = amount; left > 0;) {
    result = addDays(result, 1);
    const weekday = new Date(result).getUTCDay();
    left -= weekday === 0 || weekday === 6 ? 0 : 1;
  }
  return result;
}

export const weekdayOf = (day: string) => new Date(day).getUTCDay();

// El lunes de la semana que contiene ese día
export const mondayOf = (day: string) => addDays(day, -((weekdayOf(day) + 6) % 7));

export function dayParts(day: string) {
  const date = new Date(day);
  const weekday = WEEKDAYS[date.getUTCDay()] ?? "";
  const month = MONTHS[date.getUTCMonth()] ?? "";
  return { weekday, number: date.getUTCDate(), month };
}

// "sábado 9 de enero"
export function formatDay(day: string) {
  const { weekday, number, month } = dayParts(day);
  return `${weekday} ${number} de ${month}`;
}

// "sáb 9 ene"
export function formatShortDay(day: string) {
  const { weekday, number, month } = dayParts(day);
  return `${weekday.slice(0, 3)} ${number} ${month.slice(0, 3)}`;
}

// "3:00 p. m."
export function formatTime(date: Date) {
  const local = new Date(date.getTime() - OFFSET_MS);
  const hours = local.getUTCHours();
  const minutes = String(local.getUTCMinutes()).padStart(2, "0");
  return `${hours % 12 || 12}:${minutes}\u00A0${hours < 12 ? "a." : "p."}\u00A0m.`;
}

export const formatDateTime = (date: Date) => `${formatDay(toDay(date))}, ${formatTime(date)}`;

export function formatAgo(date: Date, now: Date) {
  const minutes = Math.max(1, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (minutes < 60) {
    return `hace ${minutes} min`;
  }
  if (minutes < 24 * 60) {
    return `hace ${Math.round(minutes / 60)} h`;
  }
  const days = Math.round(minutes / (24 * 60));
  return days === 1 ? "ayer" : `hace ${days} días`;
}
