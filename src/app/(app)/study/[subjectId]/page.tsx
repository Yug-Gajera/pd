import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { MiniProgress } from "@/components/mini-progress";
import { TopicStatusButton } from "@/components/study/topic-status-button";
import { DeleteSubjectButton } from "@/components/study/delete-subject-button";

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const userId = await requireUserId();
  const { subjectId } = await params;

  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    include: {
      topics: {
        orderBy: [{ week: "asc" }, { order: "asc" }],
        include: { _count: { select: { sessions: true, cards: true } } },
      },
    },
  });
  if (!subject) notFound();

  const done = subject.topics.filter((t) => t.status === "DONE").length;
  const weeks = [...new Set(subject.topics.map((t) => t.week ?? 0))];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <Link href="/study" className="font-mono text-xs text-muted hover:text-fg">
          ← Study
        </Link>
        <div className="mt-1 flex items-start justify-between gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {subject.name}
          </h1>
          <DeleteSubjectButton subjectId={subject.id} name={subject.name} />
        </div>
        {subject.examDate && (
          <p className="mt-1 font-mono text-xs tabular-nums text-muted">
            exam{" "}
            {subject.examDate.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
            })}
          </p>
        )}
        <MiniProgress done={done} total={subject.topics.length} className="mt-4" />
      </header>

      <div className="flex flex-col gap-5">
        {weeks.map((week) => (
          <section key={week}>
            <h2 className="mb-2 font-mono text-xs uppercase tracking-widest text-muted">
              {week === 0 ? "Unscheduled" : `Week ${week}`}
            </h2>
            <ul className="flex flex-col">
              {subject.topics
                .filter((t) => (t.week ?? 0) === week)
                .map((topic) => (
                  <li
                    key={topic.id}
                    className="flex min-h-12 items-center gap-3 border-b border-border/60 py-2"
                  >
                    <TopicStatusButton topicId={topic.id} status={topic.status} />
                    <Link
                      href={`/study/topic/${topic.id}`}
                      className={`min-w-0 flex-1 truncate text-[15px] ${
                        topic.status === "DONE" ? "text-faint" : ""
                      }`}
                    >
                      {topic.name}
                    </Link>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-faint">
                      {topic._count.sessions > 0 && `${topic._count.sessions}s`}
                      {topic._count.sessions > 0 && topic._count.cards > 0 && " · "}
                      {topic._count.cards > 0 && `${topic._count.cards}c`}
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-xs text-faint">
        Tap the circle to cycle status: not started → in progress → done. Tap a
        topic to log sessions and manage flashcards.
      </p>
    </div>
  );
}
