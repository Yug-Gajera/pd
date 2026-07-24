"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCard, saveCards, updateCard } from "@/lib/actions/study";

type Card = { id: string; front: string; back: string; due: string; reps: number };
type DraftCard = { front: string; back: string };

const inputCls =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm placeholder:text-faint focus:border-border-strong";

export function CardsManager({
  topicId,
  initialCards,
}: {
  topicId: string;
  initialCards: Card[];
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<DraftCard[] | null>(null); // AI output under review
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualFront, setManualFront] = useState("");
  const [manualBack, setManualBack] = useState("");
  const [pending, startTransition] = useTransition();

  async function generate() {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId, notes: notes || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setDrafts(data.cards);
      setShowNotes(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed — try again.");
    } finally {
      setGenerating(false);
    }
  }

  function acceptDrafts() {
    if (!drafts) return;
    startTransition(async () => {
      await saveCards(
        topicId,
        drafts.filter((d) => d.front.trim() && d.back.trim()),
      );
      setDrafts(null);
      setNotes("");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Existing cards */}
      {initialCards.length > 0 && (
        <ul className="flex flex-col gap-2">
          {initialCards.map((card) => (
            <ExistingCard key={card.id} card={card} />
          ))}
        </ul>
      )}

      {/* AI drafts under review */}
      {drafts && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber/40 bg-amber-soft p-4">
          <p className="text-sm font-medium">
            {drafts.length} generated cards — review before saving
          </p>
          <ul className="flex flex-col gap-2">
            {drafts.map((d, i) => (
              <li key={i} className="flex flex-col gap-1.5 rounded-lg bg-ink/40 p-3">
                <div className="flex items-start gap-2">
                  <textarea
                    value={d.front}
                    rows={2}
                    onChange={(e) =>
                      setDrafts(
                        drafts.map((c, j) =>
                          j === i ? { ...c, front: e.target.value } : c,
                        ),
                      )
                    }
                    aria-label="Card front"
                    className={`${inputCls} resize-none`}
                  />
                  <button
                    type="button"
                    aria-label="Remove card"
                    onClick={() => setDrafts(drafts.filter((_, j) => j !== i))}
                    className="mt-1 shrink-0 text-faint hover:text-danger"
                  >
                    ×
                  </button>
                </div>
                <textarea
                  value={d.back}
                  rows={2}
                  onChange={(e) =>
                    setDrafts(
                      drafts.map((c, j) => (j === i ? { ...c, back: e.target.value } : c)),
                    )
                  }
                  aria-label="Card back"
                  className={`${inputCls} resize-none text-muted`}
                />
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={acceptDrafts}
              disabled={pending || drafts.length === 0}
              className="rounded-lg bg-amber px-4 py-2 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Saving…" : `Save ${drafts.length} cards`}
            </button>
            <button
              type="button"
              onClick={() => setDrafts(null)}
              className="rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-fg"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Generate + manual add */}
      {!drafts && (
        <div className="flex flex-col gap-3">
          {showNotes && (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              placeholder="Optional: paste your notes on this topic — cards will be based on them. Leave empty to generate from the topic + syllabus."
              className={`${inputCls} resize-y leading-relaxed`}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => (showNotes ? generate() : setShowNotes(true))}
              disabled={generating}
              className="rounded-lg border border-amber/50 bg-amber-soft px-4 py-2 text-sm font-medium text-amber transition-colors hover:border-amber disabled:opacity-50"
            >
              {generating
                ? "Generating…"
                : showNotes
                  ? "Generate cards"
                  : "✦ Generate cards with AI"}
            </button>
            {showNotes && !generating && (
              <button
                type="button"
                onClick={() => setShowNotes(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-fg"
              >
                Cancel
              </button>
            )}
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}

          <details className="group">
            <summary className="cursor-pointer list-none text-sm text-muted hover:text-fg">
              + Add a card manually
            </summary>
            <form
              className="mt-2 flex flex-col gap-2"
              action={() => {
                if (!manualFront.trim() || !manualBack.trim()) return;
                startTransition(async () => {
                  await saveCards(topicId, [{ front: manualFront, back: manualBack }]);
                  setManualFront("");
                  setManualBack("");
                  router.refresh();
                });
              }}
            >
              <input
                value={manualFront}
                onChange={(e) => setManualFront(e.target.value)}
                placeholder="Front — the question"
                className={inputCls}
              />
              <input
                value={manualBack}
                onChange={(e) => setManualBack(e.target.value)}
                placeholder="Back — the answer"
                className={inputCls}
              />
              <button
                type="submit"
                disabled={pending}
                className="self-start rounded-lg border border-border px-4 py-2 text-sm text-muted transition-colors hover:text-fg disabled:opacity-50"
              >
                Add card
              </button>
            </form>
          </details>
        </div>
      )}
    </div>
  );
}

function ExistingCard({ card }: { card: Card }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  if (editing) {
    return (
      <li className="flex flex-col gap-2 rounded-lg border border-border-strong bg-surface p-3">
        <textarea value={front} rows={2} onChange={(e) => setFront(e.target.value)} className={`${inputCls} resize-none`} aria-label="Card front" />
        <textarea value={back} rows={2} onChange={(e) => setBack(e.target.value)} className={`${inputCls} resize-none`} aria-label="Card back" />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await updateCard(card.id, front, back);
                setEditing(false);
                router.refresh();
              })
            }
            className="rounded-lg bg-amber px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setFront(card.front);
              setBack(card.back);
              setEditing(false);
            }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:text-fg"
          >
            Cancel
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="rounded-lg border border-border bg-surface p-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-start justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <span className="text-sm">{card.front}</span>
        <span className="shrink-0 font-mono text-xs tabular-nums text-faint">
          {card.reps === 0 ? "new" : `due ${card.due}`}
        </span>
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          <p className="rounded-lg bg-raised p-3 text-sm text-muted">{card.back}</p>
          <div className="flex gap-3 text-xs">
            <button type="button" onClick={() => setEditing(true)} className="text-muted hover:text-fg">
              Edit
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await deleteCard(card.id);
                  router.refresh();
                })
              }
              className="text-faint hover:text-danger disabled:opacity-50"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
