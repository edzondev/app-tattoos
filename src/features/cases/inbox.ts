import type { Status } from "@/features/requests/status";
import { addDays, toDay } from "@/lib/lima";

const DAY_MS = 86_400_000;

type Row = { status: Status; statusAt: Date; expiresAt: Date | null; startsAt: Date | null };

export const isExpired = ({ status, expiresAt }: Pick<Row, "status" | "expiresAt">, now: Date) =>
  status === "quoted" && expiresAt !== null && expiresAt < now;

// Primero quien dice que pagó, luego las ideas nuevas y al final a quién recordarle
const ORDER: Partial<Record<Status, number>> = { deposit_claimed: 0, new: 1, quoted: 2 };

// Reparte los casos abiertos según lo que el tatuador tiene que hacer
export function sortInbox<T extends Row>(rows: Array<T>, now: Date) {
  const tomorrow = addDays(toDay(now), 1);
  const quoted = rows.filter((row) => row.status === "quoted" && !isExpired(row, now));
  const isSilent = (row: T) => now.getTime() - row.statusAt.getTime() >= DAY_MS;

  return {
    pending: [
      ...rows.filter(({ status }) => status === "new" || status === "deposit_claimed"),
      ...quoted.filter(isSilent),
    ].toSorted(
      (a, b) =>
        (ORDER[a.status] ?? 0) - (ORDER[b.status] ?? 0) ||
        a.statusAt.getTime() - b.statusAt.getTime(),
    ),
    waiting: quoted.filter((row) => !isSilent(row)),
    // Las de hoy y mañana, y las pasadas que faltan cerrar
    appointments: rows
      .filter(
        ({ status, startsAt }) =>
          status === "booked" && startsAt !== null && toDay(startsAt) <= tomorrow,
      )
      .toSorted((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0)),
  };
}
