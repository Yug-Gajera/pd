import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { endOfTodayUtc } from "@/lib/dates";
import { ReviewClient } from "@/components/study/review-client";

export default async function ReviewPage() {
  const userId = await requireUserId();

  const cards = await prisma.flashcard.findMany({
    where: { userId, due: { lte: endOfTodayUtc() } },
    orderBy: [{ due: "asc" }, { createdAt: "asc" }],
    include: { topic: { select: { name: true, subject: { select: { name: true } } } } },
  });

  return (
    <ReviewClient
      initialQueue={cards.map((c) => ({
        id: c.id,
        front: c.front,
        back: c.back,
        ease: c.ease,
        interval: c.interval,
        reps: c.reps,
        topicName: c.topic.name,
        subjectName: c.topic.subject.name,
      }))}
    />
  );
}
