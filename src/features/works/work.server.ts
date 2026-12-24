import { desc, eq } from "drizzle-orm";
import type { z } from "zod";

import { db } from "@/db";
import { work } from "@/db/schema";
import { deletePhotos, savePhoto } from "@/features/photos/photos.server";

import type { workSchema } from "./work.schema";

const publicColumns = { photoKey: false, createdAt: false } as const;

export const readWorks = () =>
  db.query.work.findMany({ columns: publicColumns, orderBy: desc(work.id), limit: 60 });

export const readWork = async (id: number) =>
  (await db.query.work.findFirst({ columns: publicColumns, where: eq(work.id, id) })) ?? null;

export async function createWork({ photo, ...data }: z.infer<typeof workSchema>) {
  await db.insert(work).values({ ...data, photoKey: await savePhoto("works", photo) });
}

export async function deleteWork(id: number) {
  const [deleted] = await db.delete(work).where(eq(work.id, id)).returning();
  if (deleted) {
    await deletePhotos([deleted.photoKey]);
  }
}
