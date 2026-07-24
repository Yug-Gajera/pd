import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { WorkoutLogger } from "@/components/fitness/workout-logger";
import type { PplType } from "@/generated/prisma/enums";

export default async function LogWorkoutPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; repeat?: string }>;
}) {
  const userId = await requireUserId();
  const params = await searchParams;
  const dayType: PplType = ["PUSH", "PULL", "LEGS"].includes(params.type ?? "")
    ? (params.type as PplType)
    : "PUSH";

  const [exercises, lastOfType] = await Promise.all([
    prisma.exercise.findMany({
      where: { userId },
      orderBy: [{ category: "asc" }, { muscleGroup: "asc" }, { name: "asc" }],
    }),
    params.repeat
      ? prisma.workout.findFirst({
          where: { userId, dayType },
          orderBy: { date: "desc" },
          include: {
            exercises: {
              orderBy: { order: "asc" },
              include: { sets: { orderBy: { setNumber: "asc" } } },
            },
          },
        })
      : Promise.resolve(null),
  ]);

  return (
    <WorkoutLogger
      dayType={dayType}
      exercises={exercises.map((e) => ({
        id: e.id,
        name: e.name,
        muscleGroup: e.muscleGroup,
        category: e.category,
      }))}
      prefill={
        lastOfType
          ? lastOfType.exercises.map((e) => ({
              exerciseId: e.exerciseId,
              notes: e.notes ?? "",
              sets: e.sets.map((s) => ({ reps: s.reps, weight: s.weight })),
            }))
          : null
      }
    />
  );
}
