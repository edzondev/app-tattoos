import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import { adminFn } from "@/features/auth/auth.functions";
import { idSchema } from "@/lib/schema";

import { caseActionSchema, moveSchema, quoteSchema } from "./case.schema";
import {
  moveBooking,
  readCase,
  readHistory,
  readInbox,
  runCaseAction,
  sendQuote,
} from "./case.server";

export const getInbox = adminFn().handler(readInbox);

export const inboxQuery = queryOptions({ queryKey: ["inbox"], queryFn: () => getInbox() });

export const getHistory = adminFn().handler(readHistory);

export const historyQuery = queryOptions({ queryKey: ["history"], queryFn: () => getHistory() });

export const getCase = adminFn()
  .validator(idSchema)
  .handler(async ({ data: id }) => {
    const found = await readCase(id);
    if (!found) {
      throw notFound();
    }
    return found;
  });

export const caseQuery = (id: number) =>
  queryOptions({ queryKey: ["case", id], queryFn: () => getCase({ data: id }) });

export const quoteCase = adminFn({ method: "POST" })
  .validator(quoteSchema)
  .handler(({ data: { id, price, deposit, dates } }) => sendQuote(id, price, deposit, dates));

export const updateCase = adminFn({ method: "POST" })
  .validator(caseActionSchema)
  .handler(({ data: { id, action } }) => runCaseAction(id, action));

export const moveCase = adminFn({ method: "POST" })
  .validator(moveSchema)
  .handler(({ data: { id, date } }) => moveBooking(id, date));
