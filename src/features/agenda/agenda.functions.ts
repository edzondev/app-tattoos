import { z } from "zod";

import { adminFn } from "@/features/auth/auth.functions";

import { daySchema, noteSchema } from "./agenda.schema";
import { addNote, closeDay, openDay, readWeek, removeNote } from "./agenda.server";

export const getWeek = adminFn()
  .validator(daySchema.optional())
  .handler(({ data: day }) => readWeek(day));

export const saveNote = adminFn({ method: "POST" })
  .validator(noteSchema)
  .handler(async ({ data: { startsAt, label } }) => {
    await addNote(startsAt, label);
  });

export const deleteNote = adminFn({ method: "POST" })
  .validator(z.date())
  .handler(async ({ data: startsAt }) => {
    await removeNote(startsAt);
  });

export const setDayOpen = adminFn({ method: "POST" })
  .validator(z.object({ day: daySchema, open: z.boolean() }))
  .handler(async ({ data: { day, open } }) => {
    await (open ? openDay(day) : closeDay(day));
  });
