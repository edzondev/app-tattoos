import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import { adminFn } from "@/features/auth/auth.functions";
import { fromFormData } from "@/lib/form-data";
import { idSchema } from "@/lib/schema";

import { workSchema } from "./work.schema";
import { createWork, deleteWork, readWork, readWorks } from "./work.server";

// Públicas: es lo que se ve en la portada
export const getWorks = createServerFn().handler(readWorks);

export const worksQuery = queryOptions({ queryKey: ["works"], queryFn: () => getWorks() });

export const getWork = createServerFn()
  .validator(idSchema)
  .handler(({ data: id }) => readWork(id));

export const workQuery = (id: number) =>
  queryOptions({ queryKey: ["work", id], queryFn: () => getWork({ data: id }) });

export const addWork = adminFn({ method: "POST" })
  .validator((form: FormData) => fromFormData(workSchema, form))
  .handler(({ data }) => createWork(data));

export const removeWork = adminFn({ method: "POST" })
  .validator(idSchema)
  .handler(({ data: id }) => deleteWork(id));
