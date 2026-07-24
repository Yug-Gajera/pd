"use client";

import { useTransition } from "react";
import { deleteExercise } from "@/lib/actions/fitness";

export function DeleteExerciseButton({ exerciseId }: { exerciseId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label="Delete exercise"
      disabled={pending}
      onClick={() => startTransition(() => deleteExercise(exerciseId))}
      className="text-faint transition-colors hover:text-danger disabled:opacity-50"
    >
      ×
    </button>
  );
}
