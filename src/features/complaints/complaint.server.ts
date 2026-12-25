import { and, desc, eq, isNull } from "drizzle-orm";

import { db } from "@/db";
import { complaint } from "@/db/schema";
import { addWorkdays, toDay } from "@/lib/lima";

import type { ComplaintInput } from "./complaint.schema";

// Plazo legal, improrrogable (art. 6 del reglamento, D.S. 101-2022-PCM)
const ANSWER_WORKDAYS = 15;

const withDeadline = (row: typeof complaint.$inferSelect) => ({
  ...row,
  deadline: addWorkdays(toDay(row.createdAt), ANSWER_WORKDAYS),
});

export type Complaint = ReturnType<typeof withDeadline>;

export async function createComplaint({
  confirmed: _confirmed,
  "cf-turnstile-response": _token,
  ...values
}: ComplaintInput) {
  return withDeadline(await db.insert(complaint).values(values).returning().get());
}

export async function readComplaints() {
  const rows = await db.query.complaint.findMany({ orderBy: desc(complaint.id) });
  return rows.map(withDeadline);
}

export const countOpenComplaints = () => db.$count(complaint, isNull(complaint.answeredAt));

// Una respuesta ya enviada no se reescribe
export async function answerComplaint(id: number, response: string) {
  const answered = await db
    .update(complaint)
    .set({ response, answeredAt: new Date() })
    .where(and(eq(complaint.id, id), isNull(complaint.answeredAt)))
    .returning();
  if (answered.length === 0) {
    throw new Error("Este reclamo ya tiene respuesta");
  }
}
