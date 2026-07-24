"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { logStudySession } from "@/lib/actions/study";
import type { StudyMethod } from "@/generated/prisma/enums";

const METHODS: { id: StudyMethod; label: string }[] = [
  { id: "ACTIVE_RECALL", label: "Active recall" },
  { id: "FEYNMAN", label: "Feynman" },
  { id: "PRACTICE_PROBLEMS", label: "Practice" },
  { id: "POMODORO", label: "Pomodoro" },
];

const inputCls =
  "w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-[15px] placeholder:text-faint focus:border-border-strong";

export function SessionLogger({ topicId }: { topicId: string }) {
  const [method, setMethod] = useState<StudyMethod>("ACTIVE_RECALL");
  const [minutes, setMinutes] = useState("");
  const [count, setCount] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function log(extra?: { minutes?: number }) {
    startTransition(async () => {
      await logStudySession({
        topicId,
        method,
        minutes: extra?.minutes ?? (minutes ? Number(minutes) : undefined),
        count: count ? Number(count) : undefined,
        notes: notes || undefined,
      });
      setMinutes("");
      setCount("");
      setNotes("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div role="tablist" aria-label="Study method" className="flex flex-wrap gap-1.5">
        {METHODS.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={method === m.id}
            onClick={() => setMethod(m.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              method === m.id
                ? "bg-amber text-ink"
                : "bg-raised text-muted hover:text-fg"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {method === "POMODORO" ? (
        <PomodoroTimer onFinish={(mins) => log({ minutes: mins })} pending={pending} />
      ) : (
        <>
          {method === "FEYNMAN" ? (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={6}
              placeholder="Explain the topic in your own words, as if teaching it to someone. Where you get stuck is what you don't know yet."
              className={`${inputCls} resize-y leading-relaxed`}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  placeholder="Minutes"
                  className={inputCls}
                />
                {method === "PRACTICE_PROBLEMS" && (
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                    placeholder="Problems solved"
                    className={inputCls}
                  />
                )}
              </div>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)"
                className={inputCls}
              />
            </>
          )}
          <button
            type="button"
            onClick={() => log()}
            disabled={pending || (method === "FEYNMAN" && !notes.trim())}
            className="self-start rounded-lg bg-amber px-4 py-2 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Logging…" : "Log session"}
          </button>
        </>
      )}

      {saved && <p className="text-xs text-good">Session logged ✓</p>}
    </div>
  );
}

function PomodoroTimer({
  onFinish,
  pending,
}: {
  onFinish: (minutes: number) => void;
  pending: boolean;
}) {
  const DURATION = 25 * 60;
  const [secondsLeft, setSecondsLeft] = useState(DURATION);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  const elapsed = DURATION - secondsLeft;
  const elapsedMins = Math.max(1, Math.round(elapsed / 60));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const finished = secondsLeft === 0;

  return (
    <div className="flex flex-col items-center gap-4 py-4">
      <p
        className={`font-mono text-5xl font-semibold tabular-nums ${
          finished ? "text-good" : running ? "text-amber" : "text-fg"
        }`}
        aria-live="polite"
      >
        {mm}:{ss}
      </p>
      <div className="flex gap-2">
        {!finished && (
          <button
            type="button"
            onClick={() => setRunning(!running)}
            className="rounded-lg bg-amber px-5 py-2 text-sm font-medium text-ink transition-opacity hover:opacity-90"
          >
            {running ? "Pause" : elapsed > 0 ? "Resume" : "Start"}
          </button>
        )}
        {(finished || elapsed > 0) && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              onFinish(finished ? 25 : elapsedMins);
              setSecondsLeft(DURATION);
              setRunning(false);
            }}
            className="rounded-lg border border-good bg-good-soft px-5 py-2 text-sm font-medium text-good transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Logging…" : `Log ${finished ? 25 : elapsedMins} min`}
          </button>
        )}
        {elapsed > 0 && !finished && (
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(DURATION);
              setRunning(false);
            }}
            className="rounded-lg border border-border px-4 py-2 text-sm text-muted transition-colors hover:text-fg"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
