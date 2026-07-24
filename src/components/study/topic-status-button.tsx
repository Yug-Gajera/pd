"use client";

import { useOptimistic, useTransition } from "react";
import { setTopicStatus } from "@/lib/actions/study";
import type { TopicStatus } from "@/generated/prisma/enums";

const NEXT: Record<TopicStatus, TopicStatus> = {
  NOT_STARTED: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: "NOT_STARTED",
};

const LABEL: Record<TopicStatus, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export function TopicStatusButton({
  topicId,
  status,
}: {
  topicId: string;
  status: TopicStatus;
}) {
  const [optimistic, setOptimistic] = useOptimistic(status);
  const [, startTransition] = useTransition();

  return (
    <button
      type="button"
      title={`${LABEL[optimistic]} — tap to change`}
      aria-label={`Status: ${LABEL[optimistic]}. Tap to change.`}
      onClick={() =>
        startTransition(async () => {
          const next = NEXT[optimistic];
          setOptimistic(next);
          await setTopicStatus(topicId, next);
        })
      }
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
        optimistic === "DONE"
          ? "border-good bg-good-soft text-good"
          : optimistic === "IN_PROGRESS"
            ? "border-amber bg-amber-soft text-amber"
            : "border-border-strong text-transparent hover:border-muted"
      }`}
    >
      {optimistic === "DONE" ? (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 13l4 4L19 7" />
        </svg>
      ) : optimistic === "IN_PROGRESS" ? (
        <span className="h-2 w-2 rounded-full bg-amber" aria-hidden="true" />
      ) : null}
    </button>
  );
}
