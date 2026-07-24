import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { PPL_LABEL } from "@/lib/ppl";
import { AddExerciseForm } from "@/components/fitness/add-exercise-form";
import { DeleteExerciseButton } from "@/components/fitness/delete-exercise-button";
import type { PplType } from "@/generated/prisma/enums";

export default async function ExercisesPage() {
  const userId = await requireUserId();
  const exercises = await prisma.exercise.findMany({
    where: { userId },
    orderBy: [{ muscleGroup: "asc" }, { name: "asc" }],
    include: { _count: { select: { entries: true } } },
  });

  const categories: PplType[] = ["PUSH", "PULL", "LEGS"];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <Link href="/fitness" className="font-mono text-xs text-muted hover:text-fg">
          ← Fitness
        </Link>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
          Exercise library
        </h1>
      </header>

      <AddExerciseForm />

      {categories.map((cat) => (
        <section key={cat}>
          <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-muted">
            {PPL_LABEL[cat]}
          </h2>
          <ul className="flex flex-col">
            {exercises
              .filter((e) => e.category === cat)
              .map((e) => (
                <li
                  key={e.id}
                  className="flex min-h-12 items-center gap-3 border-b border-border/60 py-2"
                >
                  <Link
                    href={`/fitness/exercise/${e.id}`}
                    className="min-w-0 flex-1 truncate text-[15px] hover:text-amber"
                  >
                    {e.name}
                    <span className="ml-2 text-xs text-faint">{e.muscleGroup}</span>
                  </Link>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-faint">
                    {e._count.entries > 0 && `${e._count.entries}×`}
                  </span>
                  {e._count.entries === 0 && <DeleteExerciseButton exerciseId={e.id} />}
                </li>
              ))}
          </ul>
        </section>
      ))}
      <p className="text-xs text-faint">
        Tap an exercise to see its progression chart. Exercises with logged
        workouts can&apos;t be deleted.
      </p>
    </div>
  );
}
