// new → quoted → deposit_claimed → booked → done. A `closed` se llega desde cualquiera antes de `done`.
// Una cotización vencida sigue en `quoted`: que venció se sabe por su fecha
export const STATUSES = ["new", "quoted", "deposit_claimed", "booked", "done", "closed"] as const;

export type Status = (typeof STATUSES)[number];
