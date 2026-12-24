import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { adminFn } from "@/features/auth/auth.functions";

import { workSchema } from "./work.schema";
import { createWork, deleteWork, readWork, readWorks } from "./work.server";

const idSchema = z.number().int().positive();

// Públicas: es lo que se ve en la portada
export const getWorks = createServerFn().handler(readWorks);

export const getWork = createServerFn()
  .validator(idSchema)
  .handler(({ data: id }) => readWork(id));

export const addWork = adminFn({ method: "POST" })
  .validator((form: FormData) => workSchema.parse(Object.fromEntries(form)))
  .handler(({ data }) => createWork(data));

export const removeWork = adminFn({ method: "POST" })
  .validator(idSchema)
  .handler(({ data: id }) => deleteWork(id));
