import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { loadSprint } from "@/lib/posting-data";
import { SprintGrid } from "@/components/posting/sprint-grid";
import { PostingBoard } from "@/components/posting/posting-board";

export default async function PostingPage() {
  const userId = await requireUserId();
  const sprint = await loadSprint(userId);

  const [materials, ideas] = await Promise.all([
    prisma.rawMaterial.findMany({
      where: { userId, status: "INBOX" },
      orderBy: { capturedAt: "desc" },
      select: { id: true, source: true, body: true },
    }),
    prisma.parkedIdea.findMany({
      where: { userId },
      orderBy: { parkedAt: "desc" },
      select: { id: true, idea: true, whyTempting: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          Week {sprint.week} of {sprint.config.weeks} · Day {sprint.dayNo} ·{" "}
          {sprint.streak} day streak
        </p>
        <h1 className="mt-1 flex items-baseline gap-3 font-display text-3xl font-bold tracking-tight">
          Posting
          <span className="font-mono text-sm font-normal tabular-nums text-muted">
            {sprint.weekPosts}/{sprint.config.weeklyPostTarget} this week
          </span>
        </h1>
      </header>

      <PostingBoard
        postsCount={sprint.todayFacts.postsCount}
        repliesCount={sprint.todayFacts.repliesCount}
        isRestDay={sprint.todayFacts.isRestDay}
        dailyReplyTarget={sprint.config.dailyReplyTarget}
        materials={materials}
        ideas={ideas}
        grid={<SprintGrid cells={sprint.cells} />}
      />
    </div>
  );
}
