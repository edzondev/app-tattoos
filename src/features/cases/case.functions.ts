import { adminFn } from "@/features/auth/auth.functions";

import { caseActionSchema, caseIdSchema, moveSchema, quoteSchema } from "./case.schema";
import {
  moveBooking,
  readCase,
  readHistory,
  readInbox,
  runCaseAction,
  sendQuote,
} from "./case.server";

export const getInbox = adminFn().handler(readInbox);

export const getHistory = adminFn().handler(readHistory);

export const getCase = adminFn()
  .validator(caseIdSchema)
  .handler(({ data: id }) => readCase(id));

export const quoteCase = adminFn({ method: "POST" })
  .validator(quoteSchema)
  .handler(({ data: { id, price, deposit, dates } }) => sendQuote(id, price, deposit, dates));

export const updateCase = adminFn({ method: "POST" })
  .validator(caseActionSchema)
  .handler(({ data: { id, action } }) => runCaseAction(id, action));

export const moveCase = adminFn({ method: "POST" })
  .validator(moveSchema)
  .handler(({ data: { id, date } }) => moveBooking(id, date));
