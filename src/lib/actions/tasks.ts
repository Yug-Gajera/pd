"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

function cleanTitle(raw: string): string {
  return raw.trim().slice(0, 300);
}

export async function addTask(rawTitle: string, important: boolean) {
  const userId = await requireUserId();
  const title = cleanTitle(rawTitle);
  if (!title) return;
  await prisma.task.create({ data: { userId, title, important } });
  revalidatePath("/");
}

export async function toggleTask(id: string, done: boolean) {
  const userId = await requireUserId();
  await prisma.task.updateMany({
    where: { id, userId },
    data: { done, doneAt: done ? new Date() : null },
  });
  revalidatePath("/");
}

export async function setImportant(id: string, important: boolean) {
  const userId = await requireUserId();
  await prisma.task.updateMany({ where: { id, userId }, data: { important } });
  revalidatePath("/");
}

export async function renameTask(id: string, rawTitle: string) {
  const userId = await requireUserId();
  const title = cleanTitle(rawTitle);
  if (!title) return;
  await prisma.task.updateMany({ where: { id, userId }, data: { title } });
  revalidatePath("/");
}

export async function deleteTask(id: string) {
  const userId = await requireUserId();
  await prisma.task.deleteMany({ where: { id, userId } });
  revalidatePath("/");
}
