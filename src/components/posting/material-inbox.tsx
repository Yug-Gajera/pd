"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { captureMaterial, setMaterialStatus } from "@/lib/actions/posting";
import type { MaterialSource } from "@/generated/prisma/enums";
import type { MaterialItem } from "./types";

const SOURCES: MaterialSource[] = [
  "COMMIT",
  "BUILD",
  "GYM",
  "STUDY",
  "TILES",
  "CONVERSATION",
  "MISC",
];

type Action =
  | { kind: "add"; item: MaterialItem }
  | { kind: "remove"; id: string };

function apply(items: MaterialItem[], action: Action): MaterialItem[] {
  switch (action.kind) {
    case "add":
      return [action.item, ...items];
    case "remove":
      return items.filter((m) => m.id !== action.id);
  }
}

export function MaterialInbox({
  initial,
  onUse,
}: {
  initial: MaterialItem[];
  onUse: (item: MaterialItem) => void;
}) {
  const [items, dispatch] = useOptimistic(initial, apply);
  const [, startTransition] = useTransition();
  const [source, setSource] = useState<MaterialSource>("MISC");
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  function save() {
    const body = bodyRef.current?.value.trim() ?? "";
    if (!body) return;
    const chosen = source;
    if (bodyRef.current) bodyRef.current.value = "";
    startTransition(async () => {
      dispatch({ kind: "add", item: { id: `tmp-${Date.now()}`, source: chosen, body } });
      await captureMaterial(chosen, body);
    });
    bodyRef.current?.focus();
  }

  function use(item: MaterialItem) {
    onUse(item);
    startTransition(async () => {
      dispatch({ kind: "remove", id: item.id });
      await setMaterialStatus(item.id, "USED");
    });
  }

  function discard(item: MaterialItem) {
    startTransition(async () => {
      dispatch({ kind: "remove", id: item.id });
      await setMaterialStatus(item.id, "DISCARDED");
    });
  }

  return (
    <section aria-label="Raw material inbox" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Raw material
        </h2>
        <span className="font-mono text-xs tabular-nums text-muted">
          {items.length} in inbox
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <textarea
          ref={bodyRef}
          autoFocus
          rows={2}
          enterKeyHint="enter"
          placeholder="Capture anything — a commit, a thought, a line from the gym. ⌘/Ctrl+Enter to save."
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              save();
            }
          }}
          className="w-full resize-none rounded-lg border border-border bg-surface px-4 py-3 text-[15px] placeholder:text-faint focus:border-border-strong"
        />
        <div className="flex items-center gap-2">
          <select
            value={source}
            onChange={(e) => setSource(e.target.value as MaterialSource)}
            aria-label="Source"
            className="rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs lowercase text-muted focus:border-border-strong"
          >
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s.toLowerCase()}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={save}
            className="ml-auto rounded-lg border border-border bg-surface px-4 py-2 text-sm text-muted transition-colors hover:border-border-strong hover:text-fg"
          >
            Capture
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-faint">
          Inbox empty. Capture raw material as it happens.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((m) => {
            const pending = m.id.startsWith("tmp-");
            return (
              <li
                key={m.id}
                className={`flex items-start gap-3 rounded-lg border border-border bg-surface p-3 ${
                  pending ? "opacity-60" : ""
                }`}
              >
                <span className="mt-0.5 shrink-0 rounded bg-raised px-1.5 py-0.5 font-mono text-[10px] lowercase text-muted">
                  {m.source.toLowerCase()}
                </span>
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm">
                  {m.body}
                </p>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => use(m)}
                    disabled={pending}
                    className="rounded-md px-2 py-1 font-mono text-xs text-amber transition-colors hover:bg-amber-soft disabled:opacity-40"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    onClick={() => discard(m)}
                    disabled={pending}
                    aria-label="Discard material"
                    className="rounded-md px-2 py-1 font-mono text-xs text-faint transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-40"
                  >
                    Discard
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
