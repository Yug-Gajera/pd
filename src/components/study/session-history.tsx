"use client";

import { useState, useTransition } from "react";
import { deleteStudySession } from "@/lib/actions/study";
import type { StudyMethod } from "@/generated/prisma/enums";

const METHOD_LABEL: Record<StudyMethod, string> = {
  ACTIVE_RECALL: "Active recall",
  FEYNMAN: "Feynman",
  PRACTICE_PROBLEMS: "Practice",
  POMODORO: "Pomodoro",
};

type SessionItem = {
  id: string;
  method: StudyMethod;
  minutes: number | null;
  count: number | null;
  notes: string | null;
  createdAt: string;
};

export function SessionHistory({
  topicId,
  sessions,
}: {
  topicId: string;
  sessions: SessionItem[];
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (sessions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-faint">
        No sessions logged yet.
      </p>
    );
  }

  return (
    <ul className="flex flex-col">
      {sessions.map((s) => (
        <li key={s.id} className="border-b border-border/60 py-2.5">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-raised px-2.5 py-1 text-xs text-muted">
              {METHOD_LABEL[s.method]}
            </span>
            <span className="font-mono text-xs tabular-nums text-muted">
              {s.minutes ? `${s.minutes}m` : ""}
              {s.minutes && s.count ? " · " : ""}
              {s.count ? `${s.count} problems` : ""}
            </span>
            <span className="ml-auto font-mono text-xs tabular-nums text-faint">
              {new Date(s.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}
            </span>
            {s.notes && (
              <button
                type="button"
                onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                className="text-xs text-muted hover:text-fg"
                aria-expanded={expanded === s.id}
              >
                {expanded === s.id ? "Hide" : "Notes"}
              </button>
            )}
            <button
              type="button"
              aria-label="Delete session"
              onClick={() => startTransition(() => deleteStudySession(s.id, topicId))}
              className="text-faint transition-colors hover:text-danger"
            >
              ×
            </button>
          </div>
          {expanded === s.id && s.notes && (
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-raised p-3 text-sm leading-relaxed text-muted">
              {s.notes}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
