import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { endOfTodayUtc } from "@/lib/dates";
import { MiniProgress } from "@/components/mini-progress";

export default async function StudyPage() {
  const userId = await requireUserId();

  const [semester, dueCount] = await Promise.all([
    prisma.semester.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        subjects: {
          orderBy: { createdAt: "asc" },
          include: { topics: { select: { status: true } } },
        },
      },
    }),
    prisma.flashcard.count({ where: { userId, due: { lte: endOfTodayUtc() } } }),
  ]);

  const allTopics = semester?.subjects.flatMap((s) => s.topics) ?? [];
  const doneTopics = allTopics.filter((t) => t.status === "DONE").length;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-end justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted">
            {semester
              ? `${fmt(semester.startDate)} — ${fmt(semester.endDate)}`
              : "Study"}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">
            {semester?.name ?? "Study"}
          </h1>
        </div>
        <Link
          href="/study/setup"
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted transition-colors hover:border-border-strong hover:text-fg"
        >
          + Subject
        </Link>
      </header>

      <Link
        href="/study/review"
        className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
          dueCount > 0
            ? "border-amber/40 bg-amber-soft hover:border-amber/70"
            : "border-border bg-surface hover:border-border-strong"
        }`}
      >
        <div>
          <p className="text-sm font-medium">Review queue</p>
          <p className="mt-0.5 text-xs text-muted">
            {dueCount > 0
              ? "Cards waiting for review"
              : "All clear — nothing due today"}
          </p>
        </div>
        <span
          className={`font-mono text-2xl font-semibold tabular-nums ${
            dueCount > 0 ? "text-amber" : "text-good"
          }`}
        >
          {dueCount > 0 ? dueCount : "✓"}
        </span>
      </Link>

      {!semester || semester.subjects.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-14 text-center">
          <p className="text-sm text-muted">No subjects yet.</p>
          <p className="max-w-sm text-xs text-faint">
            Paste a syllabus and get a week-by-week plan with topics you can
            track, log sessions against, and generate flashcards for.
          </p>
          <Link
            href="/study/setup"
            className="mt-2 rounded-lg bg-amber px-4 py-2 text-sm font-medium text-ink transition-opacity hover:opacity-90"
          >
            Set up a subject
          </Link>
        </div>
      ) : (
        <section className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
              Semester progress
            </h2>
          </div>
          <MiniProgress done={doneTopics} total={allTopics.length} />

          <ul className="mt-2 flex flex-col gap-3">
            {semester.subjects.map((subject) => {
              const done = subject.topics.filter((t) => t.status === "DONE").length;
              return (
                <li key={subject.id}>
                  <Link
                    href={`/study/${subject.id}`}
                    className="block rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate font-medium">{subject.name}</p>
                      {subject.examDate && (
                        <p className="shrink-0 font-mono text-xs tabular-nums text-muted">
                          exam {fmt(subject.examDate)}
                        </p>
                      )}
                    </div>
                    <MiniProgress
                      done={done}
                      total={subject.topics.length}
                      className="mt-3"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
