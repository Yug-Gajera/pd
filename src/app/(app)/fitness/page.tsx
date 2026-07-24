import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { isToday } from "@/lib/dates";
import { nextDayType, PPL_LABEL, SEED_EXERCISES } from "@/lib/ppl";
import { DeleteWorkoutButton } from "@/components/fitness/delete-workout-button";

export default async function FitnessPage() {
  const userId = await requireUserId();

  // First visit: seed the exercise library with common lifts.
  const exerciseCount = await prisma.exercise.count({ where: { userId } });
  if (exerciseCount === 0) {
    await prisma.exercise.createMany({
      data: SEED_EXERCISES.map((e) => ({ ...e, userId, isSeeded: true })),
    });
  }

  const workouts = await prisma.workout.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 14,
    include: {
      exercises: {
        orderBy: { order: "asc" },
        include: { exercise: { select: { name: true } }, sets: true },
      },
    },
  });

  const last = workouts[0] ?? null;
  const doneToday = last ? isToday(last.date) : false;
  const suggested = doneToday ? nextDayType(last!.dayType) : nextDayType(last?.dayType ?? null);
  const hasHistoryOfSuggested = workouts.some((w) => w.dayType === suggested);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-end justify-between">
        <h1 className="font-display text-3xl font-bold tracking-tight">Fitness</h1>
        <Link
          href="/fitness/exercises"
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted transition-colors hover:border-border-strong hover:text-fg"
        >
          Exercises
        </Link>
      </header>

      {/* Today card */}
      <section
        className={`rounded-xl border p-5 ${
          doneToday ? "border-good/40 bg-good-soft" : "border-amber/40 bg-amber-soft"
        }`}
      >
        {doneToday ? (
          <>
            <p className="text-sm font-medium">
              <span className="text-good">✓</span> {PPL_LABEL[last!.dayType]} day done
            </p>
            <p className="mt-1 text-xs text-muted">
              Tomorrow: {PPL_LABEL[suggested]}. Extra session anyway?
            </p>
          </>
        ) : (
          <>
            <p className="font-mono text-xs uppercase tracking-widest text-muted">
              Today
            </p>
            <p className="mt-1 font-display text-2xl font-bold tracking-tight">
              {PPL_LABEL[suggested]} day
            </p>
          </>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/fitness/log?type=${suggested}`}
            className="rounded-lg bg-amber px-4 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-90"
          >
            Start workout
          </Link>
          {hasHistoryOfSuggested && (
            <Link
              href={`/fitness/log?type=${suggested}&repeat=1`}
              className="rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-muted transition-colors hover:border-border-strong hover:text-fg"
            >
              Repeat last {PPL_LABEL[suggested]}
            </Link>
          )}
        </div>
      </section>

      {/* Recent workouts */}
      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Recent
        </h2>
        {workouts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-faint">
            No workouts yet. Start with today&apos;s {PPL_LABEL[suggested]} day.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {workouts.map((w) => {
              const volume = w.exercises
                .flatMap((e) => e.sets)
                .reduce((sum, s) => sum + s.reps * s.weight, 0);
              return (
                <li key={w.id} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">
                      {PPL_LABEL[w.dayType]}
                      <span className="ml-2 font-mono text-xs tabular-nums text-muted">
                        {w.date.toLocaleDateString("en-GB", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs tabular-nums text-muted">
                        {Math.round(volume).toLocaleString()} kg
                      </span>
                      <DeleteWorkoutButton workoutId={w.id} />
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {w.exercises
                      .map((e) => `${e.exercise.name} ×${e.sets.length}`)
                      .join(" · ")}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
