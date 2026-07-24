"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { sm2, type Rating } from "@/lib/sm2";
import { dueDateAfterDays } from "@/lib/dates";
import type { TopicStatus, StudyMethod } from "@/generated/prisma/enums";

// ---------- Semester / subject setup ----------

export async function saveSubjectPlan(input: {
  semesterId?: string;
  semester?: { name: string; startDate: string; endDate: string };
  subjectName: string;
  examDate?: string;
  syllabus: string;
  topics: { name: string; week: number }[];
}) {
  const userId = await requireUserId();

  let semesterId = input.semesterId;
  if (!semesterId) {
    if (!input.semester) throw new Error("Semester details required");
    const semester = await prisma.semester.create({
      data: {
        userId,
        name: input.semester.name.trim() || "Semester",
        startDate: new Date(input.semester.startDate),
        endDate: new Date(input.semester.endDate),
      },
    });
    semesterId = semester.id;
  } else {
    const owned = await prisma.semester.findFirst({ where: { id: semesterId, userId } });
    if (!owned) throw new Error("Semester not found");
  }

  const topics = input.topics
    .map((t) => ({ name: t.name.trim(), week: t.week }))
    .filter((t) => t.name);
  if (!input.subjectName.trim() || topics.length === 0) {
    throw new Error("Subject name and at least one topic required");
  }

  await prisma.subject.create({
    data: {
      userId,
      semesterId,
      name: input.subjectName.trim(),
      examDate: input.examDate ? new Date(input.examDate) : null,
      syllabus: input.syllabus,
      topics: {
        create: topics.map((t, i) => ({ userId, name: t.name, week: t.week, order: i })),
      },
    },
  });

  revalidatePath("/study");
  redirect("/study");
}

export async function deleteSubject(id: string) {
  const userId = await requireUserId();
  await prisma.subject.deleteMany({ where: { id, userId } });
  revalidatePath("/study");
  redirect("/study");
}

// ---------- Topics ----------

export async function setTopicStatus(id: string, status: TopicStatus) {
  const userId = await requireUserId();
  await prisma.topic.updateMany({ where: { id, userId }, data: { status } });
  revalidatePath("/study");
}

// ---------- Study sessions ----------

export async function logStudySession(input: {
  topicId: string;
  method: StudyMethod;
  minutes?: number;
  count?: number;
  notes?: string;
}) {
  const userId = await requireUserId();
  const topic = await prisma.topic.findFirst({
    where: { id: input.topicId, userId },
  });
  if (!topic) throw new Error("Topic not found");

  await prisma.$transaction([
    prisma.studySession.create({
      data: {
        userId,
        topicId: input.topicId,
        method: input.method,
        minutes: input.minutes || null,
        count: input.count || null,
        notes: input.notes?.trim() || null,
      },
    }),
    // Logging a session on an untouched topic moves it to "in progress".
    ...(topic.status === "NOT_STARTED"
      ? [
          prisma.topic.update({
            where: { id: input.topicId },
            data: { status: "IN_PROGRESS" as TopicStatus },
          }),
        ]
      : []),
  ]);

  revalidatePath(`/study/topic/${input.topicId}`);
  revalidatePath("/study");
}

export async function deleteStudySession(id: string, topicId: string) {
  const userId = await requireUserId();
  await prisma.studySession.deleteMany({ where: { id, userId } });
  revalidatePath(`/study/topic/${topicId}`);
}

// ---------- Flashcards ----------

export async function saveCards(
  topicId: string,
  cards: { front: string; back: string }[],
) {
  const userId = await requireUserId();
  const topic = await prisma.topic.findFirst({ where: { id: topicId, userId } });
  if (!topic) throw new Error("Topic not found");

  const clean = cards
    .map((c) => ({ front: c.front.trim(), back: c.back.trim() }))
    .filter((c) => c.front && c.back);
  if (clean.length === 0) return;

  await prisma.flashcard.createMany({
    data: clean.map((c) => ({ userId, topicId, front: c.front, back: c.back })),
  });

  revalidatePath(`/study/topic/${topicId}`);
  revalidatePath("/study");
  revalidatePath("/");
}

export async function updateCard(id: string, front: string, back: string) {
  const userId = await requireUserId();
  if (!front.trim() || !back.trim()) return;
  await prisma.flashcard.updateMany({
    where: { id, userId },
    data: { front: front.trim(), back: back.trim() },
  });
  revalidatePath("/study");
}

export async function deleteCard(id: string) {
  const userId = await requireUserId();
  await prisma.flashcard.deleteMany({ where: { id, userId } });
  revalidatePath("/study");
  revalidatePath("/");
}

export async function reviewCard(id: string, rating: Rating) {
  const userId = await requireUserId();
  const card = await prisma.flashcard.findFirst({ where: { id, userId } });
  if (!card) throw new Error("Card not found");

  const next = sm2(
    { ease: card.ease, interval: card.interval, reps: card.reps },
    rating,
  );

  await prisma.flashcard.update({
    where: { id },
    data: {
      ease: next.ease,
      interval: next.interval,
      reps: next.reps,
      due: dueDateAfterDays(next.dueInDays),
      lastReviewedAt: new Date(),
    },
  });

  revalidatePath("/study/review");
  revalidatePath("/study");
  revalidatePath("/");
}
