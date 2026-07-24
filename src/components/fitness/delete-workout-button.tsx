"use client";

import { useTransition } from "react";
import { deleteWorkout } from "@/lib/actions/fitness";

export function DeleteWorkoutButton({ workoutId }: { workoutId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label="Delete workout"
      disabled={pending}
      onClick={() => {
        if (window.confirm("Delete this workout?")) {
          startTransition(() => deleteWorkout(workoutId));
        }
      }}
      className="text-faint transition-colors hover:text-danger disabled:opacity-50"
    >
      ×
    </button>
  );
}
