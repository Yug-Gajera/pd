"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { logPost, setReplies, setRestDay } from "@/lib/actions/posting";
import type { PostKind } from "@/generated/prisma/enums";
import type { Prefill } from "./types";

const KINDS: { value: PostKind; label: string }[] = [
  { value: "POST", label: "Post" },
  { value: "THREAD", label: "Thread" },
  { value: "LONGFORM", label: "Longform" },
];

type FormState = {
  open: boolean;
  kind: PostKind;
  hook: string;
  url: string;
  materialId: string | null;
  // Bumped whenever the form (re)opens, to remount + refocus the hook input.
  k: number;
};

const CLOSED: FormState = {
  open: false,
  kind: "POST",
  hook: "",
  url: "",
  materialId: null,
  k: 0,
};

export function TodayCard({
  postsCount,
  repliesCount,
  isRestDay,
  dailyReplyTarget,
  prefill,
}: {
  postsCount: number;
  repliesCount: number;
  isRestDay: boolean;
  dailyReplyTarget: number;
  prefill: Prefill;
}) {
  const [, startTransition] = useTransition();

  // Posts + rest reconcile through useOptimistic: the optimistic value holds
  // while the write is pending, then falls back to the revalidated prop.
  const [posts, bumpPosts] = useOptimistic(postsCount, (n: number, d: number) => n + d);
  const [rest, setRestOptimistic] = useOptimistic(isRestDay, (_: boolean, v: boolean) => v);

  // Replies: local state leads; the server sync is debounced so a burst of
  // taps is a single write. No prop→state effect — the counter owns its value
  // for the session and the debounced write keeps the server equal to it.
  const [replies, setRepliesLocal] = useState(repliesCount);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function bumpReplies(delta: number) {
    setRepliesLocal((v) => {
      const next = Math.max(0, v + delta);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        startTransition(async () => {
          await setReplies(next);
        });
      }, 500);
      return next;
    });
  }

  function toggleRest() {
    const next = !rest;
    startTransition(async () => {
      setRestOptimistic(next);
      await setRestDay(next);
    });
  }

  // Inline post form. "Use" on a material arrives as a fresh `prefill` object;
  // detecting the identity change during render (not in an effect) opens and
  // fills the form.
  const [form, setForm] = useState<FormState>(CLOSED);
  const [seenPrefill, setSeenPrefill] = useState(prefill);
  if (prefill !== seenPrefill) {
    setSeenPrefill(prefill);
    if (prefill) {
      setForm((f) => ({
        open: true,
        kind: "POST",
        hook: prefill.body,
        url: "",
        materialId: prefill.materialId,
        k: f.k + 1,
      }));
    }
  }

  function openForm() {
    setForm((f) => ({ ...CLOSED, open: true, k: f.k + 1 }));
  }

  function submitPost() {
    const hook = form.hook.trim();
    if (!hook) return;
    const payload = {
      kind: form.kind,
      hook,
      url: form.url.trim() || undefined,
      materialId: form.materialId ?? undefined,
    };
    startTransition(async () => {
      bumpPosts(1);
      await logPost(payload);
    });
    setForm((f) => ({ ...CLOSED, k: f.k }));
  }

  const replyTargetMet = replies >= dailyReplyTarget;
  const posted = posts >= 1;

  return (
    <section
      className={`flex flex-col gap-4 rounded-xl border p-5 ${
        rest ? "border-border bg-surface" : "border-amber/40 bg-amber-soft"
      }`}
    >
      <div className="flex items-baseline justify-between">
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          {rest ? "Rest day" : "Today"}
        </p>
        <button
          type="button"
          onClick={toggleRest}
          aria-pressed={rest}
          className="font-mono text-[11px] text-muted underline-offset-2 hover:text-fg hover:underline"
        >
          {rest ? "Resume posting" : "Mark rest day"}
        </button>
      </div>

      {!rest && (
        <div className="flex flex-col gap-4">
          {/* Posted */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className={posted ? "text-good" : "text-faint"} aria-hidden="true">
                {posted ? "✓" : "○"}
              </span>
              <div>
                <p className="text-sm font-medium">Posted</p>
                <p className="font-mono text-xs tabular-nums text-muted">
                  {posts} today
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openForm}
              className="rounded-lg bg-amber px-4 py-2 text-sm font-medium text-ink transition-opacity hover:opacity-90"
            >
              + Post
            </button>
          </div>

          {form.open && (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-ink/40 p-3">
              <div className="flex gap-1.5">
                {KINDS.map((k) => (
                  <button
                    key={k.value}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, kind: k.value }))}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                      form.kind === k.value
                        ? "bg-raised text-fg"
                        : "text-muted hover:text-fg"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <input
                key={form.k}
                autoFocus
                value={form.hook}
                onChange={(e) => setForm((f) => ({ ...f, hook: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submitPost();
                  if (e.key === "Escape") setForm((f) => ({ ...f, open: false }));
                }}
                placeholder="Hook — the line that makes them stop"
                autoComplete="off"
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm placeholder:text-faint focus:border-border-strong"
              />
              <input
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submitPost();
                  if (e.key === "Escape") setForm((f) => ({ ...f, open: false }));
                }}
                placeholder="URL (optional)"
                inputMode="url"
                autoComplete="off"
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm placeholder:text-faint focus:border-border-strong"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, open: false }))}
                  className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-fg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitPost}
                  disabled={!form.hook.trim()}
                  className="rounded-md bg-amber px-3 py-1.5 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  Log post
                </button>
              </div>
            </div>
          )}

          {/* Replies tap counter */}
          <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
            <div className="flex items-center gap-2.5">
              <span className={replyTargetMet ? "text-good" : "text-faint"} aria-hidden="true">
                {replyTargetMet ? "✓" : "○"}
              </span>
              <div>
                <p className="text-sm font-medium">Replies</p>
                <p className="font-mono text-xs tabular-nums text-muted">
                  <span className={replyTargetMet ? "text-good" : "text-fg"}>
                    {replies}
                  </span>
                  /{dailyReplyTarget}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => bumpReplies(-1)}
                disabled={replies === 0}
                aria-label="One fewer reply"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-lg text-muted transition-colors hover:border-border-strong hover:text-fg disabled:opacity-30"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => bumpReplies(1)}
                aria-label="Add a reply"
                className="flex h-10 min-w-14 items-center justify-center rounded-lg bg-raised px-3 text-lg font-medium text-fg transition-colors hover:bg-border"
              >
                +1
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
