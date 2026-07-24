"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { saveWorkout } from "@/lib/actions/fitness";
import { PPL_LABEL } from "@/lib/ppl";
import type { PplType } from "@/generated/prisma/enums";

type ExerciseOption = {
  id: string;
  name: string;
  muscleGroup: string;
  category: PplType;
};

type SetDraft = { reps: string; weight: string };
type EntryDraft = { exerciseId: string; notes: string; sets: SetDraft[] };

const DAY_TYPES: PplType[] = ["PUSH", "PULL", "LEGS"];

export function WorkoutLogger({
  dayType: initialDayType,
  exercises,
  prefill,
}: {
  dayType: PplType;
  exercises: ExerciseOption[];
  prefill: { exerciseId: string; notes: string; sets: { reps: number; weight: number }[] }[] | null;
}) {
  const [dayType, setDayType] = useState<PplType>(initialDayType);
  const [entries, setEntries] = useState<EntryDraft[]>(
    prefill?.map((p) => ({
      exerciseId: p.exerciseId,
      notes: p.notes,
      sets: p.sets.map((s) => ({ reps: String(s.reps), weight: String(s.weight) })),
    })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const byId = new Map(exercises.map((e) => [e.id, e]));
  const matching = exercises.filter((e) => e.category === dayType);
  const others = exercises.filter((e) => e.category !== dayType);
  const usedIds = new Set(entries.map((e) => e.exerciseId));

  function addEntry(exerciseId: string) {
    if (!exerciseId) return;
    setEntries([
      ...entries,
      { exerciseId, notes: "", sets: [{ reps: "", weight: "" }] },
    ]);
  }

  function patchEntry(i: number, patch: Partial<EntryDraft>) {
    setEntries(entries.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  }

  function save() {
    setError(null);
    const payload = {
      dayType,
      exercises: entries
        .map((e) => ({
          exerciseId: e.exerciseId,
          notes: e.notes || undefined,
          sets: e.sets
            .map((s) => ({ reps: Number(s.reps), weight: Number(s.weight) }))
            .filter((s) => s.reps > 0 && !Number.isNaN(s.weight)),
        }))
        .filter((e) => e.sets.length > 0),
    };
    if (payload.exercises.length === 0) {
      setError("Log at least one set (reps + weight) before saving.");
      return;
    }
    startTransition(async () => {
      try {
        await saveWorkout(payload);
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e) throw e; // redirect
        setError(e instanceof Error ? e.message : "Saving failed.");
      }
    });
  }

  const totalSets = entries.reduce(
    (n, e) => n + e.sets.filter((s) => Number(s.reps) > 0).length,
    0,
  );

  return (
    <div className="flex flex-col gap-6 pb-24">
      <header className="flex items-center justify-between">
        <div>
          <Link href="/fitness" className="font-mono text-xs text-muted hover:text-fg">
            ← Fitness
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
            Log workout
          </h1>
        </div>
        <div role="radiogroup" aria-label="Day type" className="flex gap-1.5">
          {DAY_TYPES.map((t) => (
            <button
              key={t}
              role="radio"
              aria-checked={dayType === t}
              onClick={() => setDayType(t)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                dayType === t ? "bg-amber text-ink" : "bg-raised text-muted hover:text-fg"
              }`}
            >
              {PPL_LABEL[t]}
            </button>
          ))}
        </div>
      </header>

      {entries.map((entry, i) => {
        const ex = byId.get(entry.exerciseId);
        return (
          <section
            key={`${entry.exerciseId}-${i}`}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-medium">{ex?.name ?? "Exercise"}</h2>
              <button
                type="button"
                aria-label={`Remove ${ex?.name}`}
                onClick={() => setEntries(entries.filter((_, j) => j !== i))}
                className="text-faint transition-colors hover:text-danger"
              >
                ×
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <div className="grid grid-cols-[2rem_1fr_1fr_2rem] items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-faint">
                <span>Set</span>
                <span>kg</span>
                <span>Reps</span>
                <span />
              </div>
              {entry.sets.map((set, j) => (
                <div
                  key={j}
                  className="grid grid-cols-[2rem_1fr_1fr_2rem] items-center gap-2"
                >
                  <span className="font-mono text-sm tabular-nums text-muted">
                    {j + 1}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    value={set.weight}
                    placeholder="0"
                    onChange={(e) =>
                      patchEntry(i, {
                        sets: entry.sets.map((s, k) =>
                          k === j ? { ...s, weight: e.target.value } : s,
                        ),
                      })
                    }
                    aria-label={`Set ${j + 1} weight in kg`}
                    className="w-full rounded-lg border border-border bg-ink px-3 py-2.5 text-center font-mono tabular-nums focus:border-border-strong"
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={set.reps}
                    placeholder="0"
                    onChange={(e) =>
                      patchEntry(i, {
                        sets: entry.sets.map((s, k) =>
                          k === j ? { ...s, reps: e.target.value } : s,
                        ),
                      })
                    }
                    aria-label={`Set ${j + 1} reps`}
                    className="w-full rounded-lg border border-border bg-ink px-3 py-2.5 text-center font-mono tabular-nums focus:border-border-strong"
                  />
                  <button
                    type="button"
                    aria-label={`Remove set ${j + 1}`}
                    onClick={() =>
                      patchEntry(i, { sets: entry.sets.filter((_, k) => k !== j) })
                    }
                    className="text-center text-faint transition-colors hover:text-danger"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  patchEntry(i, {
                    sets: [...entry.sets, { ...entry.sets.at(-1) } as SetDraft],
                  })
                }
                className="self-start rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-border-strong hover:text-fg"
              >
                + Set
              </button>
            </div>

            <input
              value={entry.notes}
              onChange={(e) => patchEntry(i, { notes: e.target.value })}
              placeholder="Notes — e.g. felt heavy, paused reps"
              className="mt-3 w-full rounded-lg border border-border bg-ink px-3 py-2 text-sm placeholder:text-faint focus:border-border-strong"
            />
          </section>
        );
      })}

      <select
        value=""
        onChange={(e) => addEntry(e.target.value)}
        aria-label="Add exercise"
        className="w-full appearance-none rounded-xl border border-dashed border-border bg-surface px-4 py-3.5 text-sm text-muted focus:border-border-strong"
      >
        <option value="" disabled>
          + Add exercise…
        </option>
        <optgroup label={`${PPL_LABEL[dayType]} day`}>
          {matching.map((e) => (
            <option key={e.id} value={e.id} disabled={usedIds.has(e.id)}>
              {e.name} — {e.muscleGroup}
            </option>
          ))}
        </optgroup>
        <optgroup label="Everything else">
          {others.map((e) => (
            <option key={e.id} value={e.id} disabled={usedIds.has(e.id)}>
              {e.name} — {e.muscleGroup}
            </option>
          ))}
        </optgroup>
      </select>

      {error && <p className="text-sm text-danger">{error}</p>}

      {/* Sticky save — reachable with a thumb, above the mobile tab bar */}
      <div className="fixed inset-x-0 bottom-14 z-30 border-t border-border bg-ink/95 px-4 py-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={pending || totalSets === 0}
            className="flex-1 rounded-xl bg-amber py-3.5 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-40 sm:flex-none sm:px-8"
          >
            {pending ? "Saving…" : `Save workout (${totalSets} sets)`}
          </button>
        </div>
      </div>
    </div>
  );
}
