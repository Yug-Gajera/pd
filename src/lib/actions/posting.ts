"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { todayYmd, ymdToUtcDate } from "@/lib/dates";
import type {
  PostKind,
  MaterialSource,
  MaterialStatus,
} from "@/generated/prisma/enums";

// The sprint surfaces on both the home card and /posting, so both revalidate
// after every write.
function revalidate() {
  revalidatePath("/posting");
  revalidatePath("/");
}

// ---------- Today: posts / replies / rest ----------

export async function logPost(input: {
  kind: PostKind;
  hook: string;
  url?: string;
  materialId?: string;
}) {
  const userId = await requireUserId();
  const hook = input.hook.trim();
  if (!hook) throw new Error("A hook is required");
  const url = input.url?.trim() || null;
  const date = ymdToUtcDate(todayYmd());

  // Only link material the signed-in user actually owns.
  let materialId: string | null = null;
  if (input.materialId) {
    const owned = await prisma.rawMaterial.findFirst({
      where: { id: input.materialId, userId },
      select: { id: true },
    });
    materialId = owned?.id ?? null;
  }

  await prisma.$transaction([
    prisma.postingDay.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, postsCount: 1 },
      update: { postsCount: { increment: 1 } },
    }),
    prisma.post.create({
      data: { userId, date, kind: input.kind, hook, url, materialId },
    }),
    ...(materialId
      ? [
          prisma.rawMaterial.updateMany({
            where: { id: materialId, userId },
            data: { status: "USED" },
          }),
        ]
      : []),
  ]);

  revalidate();
}

/** Absolute reply count for today (the tap counter debounces then syncs). */
export async function setReplies(count: number) {
  const userId = await requireUserId();
  const value = Math.max(0, Math.min(Math.round(count), 999));
  const date = ymdToUtcDate(todayYmd());
  await prisma.postingDay.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, repliesCount: value },
    update: { repliesCount: value },
  });
  revalidate();
}

export async function setRestDay(isRest: boolean) {
  const userId = await requireUserId();
  const date = ymdToUtcDate(todayYmd());
  await prisma.postingDay.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, isRestDay: isRest },
    update: { isRestDay: isRest },
  });
  revalidate();
}

// ---------- Raw material inbox ----------

export async function captureMaterial(source: MaterialSource, body: string) {
  const userId = await requireUserId();
  const text = body.trim();
  if (!text) return;
  await prisma.rawMaterial.create({ data: { userId, source, body: text } });
  revalidate();
}

export async function setMaterialStatus(id: string, status: MaterialStatus) {
  const userId = await requireUserId();
  await prisma.rawMaterial.updateMany({ where: { id, userId }, data: { status } });
  revalidate();
}

// ---------- Parked ideas ----------

export async function parkIdea(idea: string, whyTempting?: string) {
  const userId = await requireUserId();
  const text = idea.trim();
  if (!text) return;
  await prisma.parkedIdea.create({
    data: { userId, idea: text, whyTempting: whyTempting?.trim() || null },
  });
  revalidate();
}
