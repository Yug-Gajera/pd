"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import type { PplType } from "@/generated/prisma/enums";

export async function addExercise(input: {
  name: string;
  muscleGroup: string;
  category: PplType;
}) {
  const userId = await requireUserId();
  const name = input.name.trim();
  const muscleGroup = input.muscleGroup.trim() || "Other";
  if (!name) return;
  await prisma.exercise.create({
    data: { userId, name, muscleGroup, category: input.category },
  });
  revalidatePath("/fitness/exercises");
  revalidatePath("/fitness/log");
}

export async function deleteExercise(id: string) {
  const userId = await requireUserId();
  await prisma.exercise.deleteMany({ where: { id, userId } });
  revalidatePath("/fitness/exercises");
}

export type WorkoutDraft = {
  dayType: PplType;
  exercises: {
    exerciseId: string;
    notes?: string;
    sets: { reps: number; weight: number }[];
  }[];
};

export async function saveWorkout(draft: WorkoutDraft) {
  const userId = await requireUserId();

  const exercises = draft.exercises
    .map((e) => ({
      ...e,
      sets: e.sets.filter((s) => s.reps > 0 && s.weight >= 0),
    }))
    .filter((e) => e.sets.length > 0);
  if (exercises.length === 0) throw new Error("Log at least one set");

  // Ownership check on every referenced exercise.
  const owned = await prisma.exercise.count({
    where: { id: { in: exercises.map((e) => e.exerciseId) }, userId },
  });
  if (owned !== new Set(exercises.map((e) => e.exerciseId)).size) {
    throw new Error("Unknown exercise");
  }

  await prisma.workout.create({
    data: {
      userId,
      dayType: draft.dayType,
      exercises: {
        create: exercises.map((e, i) => ({
          userId,
          exerciseId: e.exerciseId,
          order: i,
          notes: e.notes?.trim() || null,
          sets: {
            create: e.sets.map((s, j) => ({
              setNumber: j + 1,
              reps: Math.round(s.reps),
              weight: s.weight,
            })),
          },
        })),
      },
    },
  });

  revalidatePath("/fitness");
  revalidatePath("/");
  redirect("/fitness");
}

export async function deleteWorkout(id: string) {
  const userId = await requireUserId();
  await prisma.workout.deleteMany({ where: { id, userId } });
  revalidatePath("/fitness");
  revalidatePath("/");
}
