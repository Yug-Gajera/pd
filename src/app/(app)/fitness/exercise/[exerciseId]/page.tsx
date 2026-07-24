import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { PPL_LABEL } from "@/lib/ppl";
import { ProgressChart } from "@/components/fitness/progress-chart";

export default async function ExerciseHistoryPage({
  params,
}: {
  params: Promise<{ exerciseId: string }>;
}) {
  const userId = await requireUserId();
  const { exerciseId } = await params;

  const exercise = await prisma.exercise.findFirst({
    where: { id: exerciseId, userId },
    include: {
      entries: {
        include: {
          workout: { select: { date: true } },
          sets: { orderBy: { setNumber: "asc" } },
        },
      },
    },
  });
  if (!exercise) notFound();

  const sessions = exercise.entries
    .filter((e) => e.sets.length > 0)
    .map((e) => {
      const topWeight = Math.max(...e.sets.map((s) => s.weight));
      const topSet = e.sets.reduce((best, s) => (s.weight > best.weight ? s : best));
      const volume = e.sets.reduce((sum, s) => sum + s.reps * s.weight, 0);
      return {
        date: e.workout.date,
        topWeight,
        topSetReps: topSet.reps,
        volume,
        sets: e.sets.map((s) => ({ reps: s.reps, weight: s.weight })),
        notes: e.notes,
      };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  // A session is a weight-PR if its top set beats every previous session.
  let runningMax = -Infinity;
  const withPr = sessions.map((s) => {
    const pr = s.topWeight > runningMax;
    runningMax = Math.max(runningMax, s.topWeight);
    return { ...s, pr };
  });

  const allTimePr = withPr.filter((s) => s.pr).at(-1);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <Link
          href="/fitness/exercises"
          className="font-mono text-xs text-muted hover:text-fg"
        >
          ← Exercises
        </Link>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
          {exercise.name}
        </h1>
        <p className="mt-1 font-mono text-xs text-muted">
          {exercise.muscleGroup} · {PPL_LABEL[exercise.category]}
        </p>
      </header>

      {sessions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-faint">
          No logged sets yet — this chart fills in as you train.
        </p>
      ) : (
        <>
          {allTimePr && (
            <div className="flex items-baseline gap-3 rounded-xl border border-border bg-surface p-4">
              <span className="font-mono text-3xl font-semibold tabular-nums">
                {fmtKg(allTimePr.topWeight)}
                <span className="ml-1 text-base font-normal text-muted">kg</span>
              </span>
              <div>
                <p className="text-sm">
                  All-time PR{" "}
                  <span className="text-muted">× {allTimePr.topSetReps} reps</span>
                </p>
                <p className="font-mono text-xs tabular-nums text-faint">
                  {allTimePr.date.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          )}

          <ProgressChart
            title="Top set weight"
            unit="kg"
            points={withPr.map((s) => ({
              date: s.date.toISOString(),
              value: s.topWeight,
              pr: s.pr,
            }))}
          />
          <ProgressChart
            title="Session volume"
            unit="kg"
            points={withPr.map((s) => ({
              date: s.date.toISOString(),
              value: Math.round(s.volume),
            }))}
          />

          <section className="flex flex-col gap-2">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
              Sessions
            </h2>
            <ul className="flex flex-col">
              {[...withPr].reverse().map((s, i) => (
                <li key={i} className="border-b border-border/60 py-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {s.date.toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                      {s.pr && <span className="ml-2 text-amber">PR</span>}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-faint">
                      vol {Math.round(s.volume).toLocaleString()} kg
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-sm tabular-nums">
                    {s.sets.map((set) => `${fmtKg(set.weight)}×${set.reps}`).join("  ")}
                  </p>
                  {s.notes && <p className="mt-1 text-xs text-muted">{s.notes}</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function fmtKg(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
