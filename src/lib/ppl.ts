import type { PplType } from "@/generated/prisma/enums";

export const PPL_LABEL: Record<PplType, string> = {
  PUSH: "Push",
  PULL: "Pull",
  LEGS: "Legs",
};

const ROTATION: PplType[] = ["PUSH", "PULL", "LEGS"];

/** 6-day PPL: the day after a workout is simply the next in the cycle. */
export function nextDayType(last: PplType | null): PplType {
  if (!last) return "PUSH";
  return ROTATION[(ROTATION.indexOf(last) + 1) % ROTATION.length];
}

export const SEED_EXERCISES: { name: string; muscleGroup: string; category: PplType }[] = [
  // Push
  { name: "Bench Press", muscleGroup: "Chest", category: "PUSH" },
  { name: "Incline Dumbbell Press", muscleGroup: "Chest", category: "PUSH" },
  { name: "Dips", muscleGroup: "Chest", category: "PUSH" },
  { name: "Overhead Press", muscleGroup: "Shoulders", category: "PUSH" },
  { name: "Lateral Raise", muscleGroup: "Shoulders", category: "PUSH" },
  { name: "Tricep Pushdown", muscleGroup: "Triceps", category: "PUSH" },
  { name: "Overhead Tricep Extension", muscleGroup: "Triceps", category: "PUSH" },
  // Pull
  { name: "Deadlift", muscleGroup: "Back", category: "PULL" },
  { name: "Pull-up", muscleGroup: "Back", category: "PULL" },
  { name: "Barbell Row", muscleGroup: "Back", category: "PULL" },
  { name: "Lat Pulldown", muscleGroup: "Back", category: "PULL" },
  { name: "Face Pull", muscleGroup: "Rear Delts", category: "PULL" },
  { name: "Barbell Curl", muscleGroup: "Biceps", category: "PULL" },
  { name: "Hammer Curl", muscleGroup: "Biceps", category: "PULL" },
  // Legs
  { name: "Squat", muscleGroup: "Quads", category: "LEGS" },
  { name: "Leg Press", muscleGroup: "Quads", category: "LEGS" },
  { name: "Leg Extension", muscleGroup: "Quads", category: "LEGS" },
  { name: "Romanian Deadlift", muscleGroup: "Hamstrings", category: "LEGS" },
  { name: "Leg Curl", muscleGroup: "Hamstrings", category: "LEGS" },
  { name: "Hip Thrust", muscleGroup: "Glutes", category: "LEGS" },
  { name: "Calf Raise", muscleGroup: "Calves", category: "LEGS" },
];
