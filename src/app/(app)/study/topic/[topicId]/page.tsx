import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { TopicStatusButton } from "@/components/study/topic-status-button";
import { SessionLogger } from "@/components/study/session-logger";
import { SessionHistory } from "@/components/study/session-history";
import { CardsManager } from "@/components/study/cards-manager";

export default async function TopicPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const userId = await requireUserId();
  const { topicId } = await params;

  const topic = await prisma.topic.findFirst({
    where: { id: topicId, userId },
    include: {
      subject: { select: { id: true, name: true } },
      sessions: { orderBy: { createdAt: "desc" } },
      cards: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!topic) notFound();

  return (
    <div className="flex flex-col gap-8">
      <header>
        <Link
          href={`/study/${topic.subject.id}`}
          className="font-mono text-xs text-muted hover:text-fg"
        >
          ← {topic.subject.name}
        </Link>
        <div className="mt-1 flex items-center gap-3">
          <TopicStatusButton topicId={topic.id} status={topic.status} />
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {topic.name}
          </h1>
        </div>
        {topic.week && (
          <p className="mt-1 font-mono text-xs text-muted">week {topic.week}</p>
        )}
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Log a session
        </h2>
        <SessionLogger topicId={topic.id} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Flashcards{" "}
          <span className="tabular-nums text-faint">({topic.cards.length})</span>
        </h2>
        <CardsManager
          topicId={topic.id}
          initialCards={topic.cards.map((c) => ({
            id: c.id,
            front: c.front,
            back: c.back,
            due: c.due.toISOString().slice(0, 10),
            reps: c.reps,
          }))}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          History{" "}
          <span className="tabular-nums text-faint">({topic.sessions.length})</span>
        </h2>
        <SessionHistory
          topicId={topic.id}
          sessions={topic.sessions.map((s) => ({
            id: s.id,
            method: s.method,
            minutes: s.minutes,
            count: s.count,
            notes: s.notes,
            createdAt: s.createdAt.toISOString(),
          }))}
        />
      </section>
    </div>
  );
}
