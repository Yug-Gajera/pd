"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { parkIdea } from "@/lib/actions/posting";
import type { IdeaItem } from "./types";

// Anti-drift: park it, don't work it. Read-only once parked — no editing,
// no promoting — that's the whole point.
export function ParkedIdeas({ initial }: { initial: IdeaItem[] }) {
  const [ideas, dispatch] = useOptimistic(
    initial,
    (list: IdeaItem[], item: IdeaItem) => [item, ...list],
  );
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function add(raw: string) {
    const idea = raw.trim();
    if (!idea) return;
    startTransition(async () => {
      dispatch({ id: `tmp-${Date.now()}`, idea, whyTempting: null });
      await parkIdea(idea);
    });
  }

  return (
    <section aria-label="Parked ideas" className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center justify-between"
      >
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Parked ideas
        </h2>
        <span className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted">
          {ideas.length}
          <span aria-hidden="true">{open ? "▾" : "▸"}</span>
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-3">
          <form
            action={() => {
              const value = inputRef.current?.value ?? "";
              if (inputRef.current) inputRef.current.value = "";
              add(value);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="Park an idea so it stops pulling at this week"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-sm placeholder:text-faint focus:border-border-strong"
            />
          </form>

          {ideas.length === 0 ? (
            <p className="text-sm text-faint">Nothing parked. Good.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {ideas.map((i) => (
                <li
                  key={i.id}
                  className={`flex gap-2 text-sm text-muted ${
                    i.id.startsWith("tmp-") ? "opacity-60" : ""
                  }`}
                >
                  <span className="text-faint" aria-hidden="true">
                    ·
                  </span>
                  <span className="min-w-0 break-words">{i.idea}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
