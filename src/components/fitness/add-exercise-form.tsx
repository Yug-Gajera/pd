"use client";

import { useState, useTransition } from "react";
import { addExercise } from "@/lib/actions/fitness";
import { PPL_LABEL } from "@/lib/ppl";
import type { PplType } from "@/generated/prisma/enums";

export function AddExerciseForm() {
  const [name, setName] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [category, setCategory] = useState<PplType>("PUSH");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 sm:flex-row"
      action={() => {
        if (!name.trim()) return;
        startTransition(async () => {
          await addExercise({ name, muscleGroup, category });
          setName("");
          setMuscleGroup("");
        });
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New exercise name"
        className="flex-1 rounded-lg border border-border bg-ink px-3 py-2.5 text-sm placeholder:text-faint focus:border-border-strong"
      />
      <input
        value={muscleGroup}
        onChange={(e) => setMuscleGroup(e.target.value)}
        placeholder="Muscle group"
        className="rounded-lg border border-border bg-ink px-3 py-2.5 text-sm placeholder:text-faint focus:border-border-strong sm:w-40"
      />
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value as PplType)}
        aria-label="Push/Pull/Legs category"
        className="rounded-lg border border-border bg-ink px-3 py-2.5 text-sm focus:border-border-strong"
      >
        {(["PUSH", "PULL", "LEGS"] as PplType[]).map((t) => (
          <option key={t} value={t}>
            {PPL_LABEL[t]}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending || !name.trim()}
        className="rounded-lg bg-amber px-4 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        Add
      </button>
    </form>
  );
}
