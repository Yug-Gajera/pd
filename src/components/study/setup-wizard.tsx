"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveSubjectPlan } from "@/lib/actions/study";

type SemesterInfo = { id: string; name: string; startDate: string; endDate: string };
type PlanTopic = { name: string; week: number };

const inputCls =
  "w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-[15px] placeholder:text-faint focus:border-border-strong";
const labelCls = "font-mono text-xs uppercase tracking-widest text-muted";

export function SetupWizard({
  existingSemester,
}: {
  existingSemester: SemesterInfo | null;
}) {
  const router = useRouter();

  // form state
  const [semName, setSemName] = useState(existingSemester?.name ?? "");
  const [semStart, setSemStart] = useState(existingSemester?.startDate ?? "");
  const [semEnd, setSemEnd] = useState(existingSemester?.endDate ?? "");
  const [subjectName, setSubjectName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [syllabus, setSyllabus] = useState("");

  const [topics, setTopics] = useState<PlanTopic[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setError(null);
    if (!subjectName.trim() || !syllabus.trim() || !semStart || !semEnd) {
      setError("Fill in the semester dates, subject name and syllabus first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName,
          syllabus,
          semesterStart: semStart,
          semesterEnd: semEnd,
          examDate: examDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setTopics(data.topics);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed — try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!topics) return;
    setError(null);
    setSaving(true);
    try {
      await saveSubjectPlan({
        semesterId: existingSemester?.id,
        semester: existingSemester
          ? undefined
          : { name: semName, startDate: semStart, endDate: semEnd },
        subjectName,
        examDate: examDate || undefined,
        syllabus,
        topics: topics.filter((t) => t.name.trim()),
      });
      // saveSubjectPlan redirects; this line only runs if redirect didn't happen
      router.push("/study");
    } catch (e) {
      // Next.js redirect() throws internally — don't show that as an error
      if (e && typeof e === "object" && "digest" in e) throw e;
      setError(e instanceof Error ? e.message : "Saving failed.");
      setSaving(false);
    }
  }

  // ---------- Step 2: review the generated plan ----------
  if (topics) {
    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className={labelCls}>Review the plan</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
            {subjectName}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Nothing is saved yet. Edit names and weeks, remove what&apos;s wrong,
            add what&apos;s missing — then save.
          </p>
        </header>

        <ul className="flex flex-col gap-2">
          {topics.map((topic, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={topic.week}
                onChange={(e) =>
                  setTopics(
                    topics.map((t, j) =>
                      j === i ? { ...t, week: Number(e.target.value) || 1 } : t,
                    ),
                  )
                }
                aria-label="Week"
                className="w-16 rounded-lg border border-border bg-surface px-2 py-2 text-center font-mono text-sm tabular-nums"
              />
              <input
                value={topic.name}
                onChange={(e) =>
                  setTopics(
                    topics.map((t, j) => (j === i ? { ...t, name: e.target.value } : t)),
                  )
                }
                aria-label="Topic name"
                className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              />
              <button
                type="button"
                aria-label={`Remove "${topic.name}"`}
                onClick={() => setTopics(topics.filter((_, j) => j !== i))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-danger-soft hover:text-danger"
              >
                ×
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() =>
            setTopics([...topics, { name: "", week: topics.at(-1)?.week ?? 1 }])
          }
          className="self-start text-sm text-muted transition-colors hover:text-fg"
        >
          + Add topic
        </button>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-amber px-5 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving…" : `Save ${topics.filter((t) => t.name.trim()).length} topics`}
          </button>
          <button
            type="button"
            onClick={() => setTopics(null)}
            disabled={saving}
            className="rounded-lg border border-border px-5 py-2.5 text-sm text-muted transition-colors hover:text-fg"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  // ---------- Step 1: the form ----------
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className={labelCls}>New subject</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
          Paste your syllabus
        </h1>
      </header>

      {!existingSemester ? (
        <fieldset className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
          <legend className={`${labelCls} px-1`}>Semester</legend>
          <input
            value={semName}
            onChange={(e) => setSemName(e.target.value)}
            placeholder="Name — e.g. Sem 5"
            className={inputCls}
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs text-muted">
              Starts
              <input
                type="date"
                value={semStart}
                onChange={(e) => setSemStart(e.target.value)}
                className={inputCls}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-muted">
              Ends
              <input
                type="date"
                value={semEnd}
                onChange={(e) => setSemEnd(e.target.value)}
                className={inputCls}
              />
            </label>
          </div>
        </fieldset>
      ) : (
        <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          Adding to <span className="text-fg">{existingSemester.name}</span>
          <span className="ml-2 font-mono text-xs">
            {existingSemester.startDate} → {existingSemester.endDate}
          </span>
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          placeholder="Subject — e.g. Operating Systems"
          className={inputCls}
        />
        <label className="flex items-center gap-3 text-xs text-muted">
          <span className="shrink-0">Exam date</span>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className={inputCls}
          />
        </label>
      </div>

      <textarea
        value={syllabus}
        onChange={(e) => setSyllabus(e.target.value)}
        rows={12}
        placeholder="Paste the raw syllabus text for this subject — units, chapters, topics, whatever format it's in…"
        className={`${inputCls} resize-y font-mono text-sm leading-relaxed`}
      />

      {error && <p className="text-sm text-danger">{error}</p>}

      <button
        type="button"
        onClick={generate}
        disabled={generating}
        className="self-start rounded-lg bg-amber px-5 py-2.5 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {generating ? "Generating plan… (can take a minute)" : "Generate plan"}
      </button>
      <p className="-mt-3 text-xs text-faint">
        Claude turns the syllabus into week-by-week topics. You review and edit
        everything before it&apos;s saved.
      </p>
    </div>
  );
}
