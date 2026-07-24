"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { reviewCard } from "@/lib/actions/study";
import { previewLabel, sm2, type Rating } from "@/lib/sm2";

type QueueCard = {
  id: string;
  front: string;
  back: string;
  ease: number;
  interval: number;
  reps: number;
  topicName: string;
  subjectName: string;
};

const RATINGS: { rating: Rating; label: string; cls: string }[] = [
  { rating: "again", label: "Again", cls: "border-danger/50 bg-danger-soft text-danger" },
  { rating: "hard", label: "Hard", cls: "border-amber/50 bg-amber-soft text-amber" },
  { rating: "good", label: "Good", cls: "border-good/50 bg-good-soft text-good" },
  { rating: "easy", label: "Easy", cls: "border-border-strong bg-raised text-fg" },
];

export function ReviewClient({ initialQueue }: { initialQueue: QueueCard[] }) {
  const [queue, setQueue] = useState(initialQueue);
  const [revealed, setRevealed] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const [, startTransition] = useTransition();

  const card = queue[0];
  const total = doneCount + queue.length;

  function rate(rating: Rating) {
    if (!card) return;
    const next = sm2({ ease: card.ease, interval: card.interval, reps: card.reps }, rating);
    setRevealed(false);
    if (rating === "again") {
      // Card stays in today's queue — move to the back with updated SM-2 state.
      setQueue([
        ...queue.slice(1),
        { ...card, ease: next.ease, interval: next.interval, reps: next.reps },
      ]);
    } else {
      setQueue(queue.slice(1));
      setDoneCount((n) => n + 1);
    }
    startTransition(() => reviewCard(card.id, rating));
  }

  if (!card) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
        <span className="text-4xl text-good" aria-hidden="true">
          ✓
        </span>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {total > 0 ? "Queue clear" : "Nothing due today"}
        </h1>
        <p className="text-sm text-muted">
          {total > 0
            ? `${doneCount} card${doneCount === 1 ? "" : "s"} reviewed.`
            : "Come back tomorrow, or generate cards from a topic."}
        </p>
        <Link href="/" className="mt-2 text-sm text-amber hover:underline">
          ← Back to today
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70dvh] flex-col">
      <header className="flex items-baseline justify-between">
        <Link href="/study" className="font-mono text-xs text-muted hover:text-fg">
          ← Study
        </Link>
        <p className="font-mono text-xs tabular-nums text-muted">
          {doneCount + 1} / {total}
        </p>
      </header>

      <button
        type="button"
        onClick={() => setRevealed(true)}
        disabled={revealed}
        className="mt-6 flex flex-1 flex-col rounded-2xl border border-border bg-surface p-6 text-left transition-colors enabled:hover:border-border-strong"
        aria-label={revealed ? undefined : "Tap to reveal answer"}
      >
        <p className="font-mono text-[11px] uppercase tracking-widest text-faint">
          {card.subjectName} · {card.topicName}
        </p>
        <p className="mt-6 text-xl leading-relaxed">{card.front}</p>
        {revealed ? (
          <>
            <hr className="my-6 border-border" />
            <p className="whitespace-pre-wrap text-lg leading-relaxed text-muted">
              {card.back}
            </p>
          </>
        ) : (
          <p className="mt-auto pt-10 text-center text-sm text-faint">
            tap to reveal
          </p>
        )}
      </button>

      <div className="mt-4 pb-2">
        {revealed ? (
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map(({ rating, label, cls }) => (
              <button
                key={rating}
                type="button"
                onClick={() => rate(rating)}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl border font-medium transition-transform active:scale-95 ${cls}`}
              >
                <span className="text-sm">{label}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-70">
                  {previewLabel(
                    { ease: card.ease, interval: card.interval, reps: card.reps },
                    rating,
                  )}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="w-full rounded-xl bg-amber py-4 text-sm font-medium text-ink transition-transform active:scale-[0.98]"
          >
            Show answer
          </button>
        )}
      </div>
    </div>
  );
}
