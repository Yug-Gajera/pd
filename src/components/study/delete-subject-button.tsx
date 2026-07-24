"use client";

import { useTransition } from "react";
import { deleteSubject } from "@/lib/actions/study";

export function DeleteSubjectButton({
  subjectId,
  name,
}: {
  subjectId: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (
          window.confirm(
            `Delete "${name}" with all its topics, sessions and flashcards?`,
          )
        ) {
          startTransition(() => deleteSubject(subjectId));
        }
      }}
      className="rounded-md px-2 py-1 text-xs text-faint transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
    >
      Delete
    </button>
  );
}
