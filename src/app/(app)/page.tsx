import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { endOfTodayUtc, formatTodayLong, isToday } from "@/lib/dates";
import { nextDayType, PPL_LABEL } from "@/lib/ppl";
import { TaskList } from "@/components/task-list";
import { TodayProgress } from "@/components/today-progress";
import { loadSprint } from "@/lib/posting-data";

export default async function HomePage() {
  const userId = await requireUserId();

  const [tasks, dueCards, recentlyReviewed, lastWorkout, sprint] = await Promise.all([
    // Open tasks carry over from previous days; completed ones only show
    // (and count) on the day they were finished.
    prisma.task.findMany({
      where: {
        userId,
        OR: [
          { done: false },
          { doneAt: { gte: new Date(Date.now() - 48 * 60 * 60 * 1000) } },
        ],
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.flashcard.count({ where: { userId, due: { lte: endOfTodayUtc() } } }),
    prisma.flashcard.findMany({
      where: {
        userId,
        lastReviewedAt: { gte: new Date(Date.now() - 48 * 60 * 60 * 1000) },
      },
      select: { lastReviewedAt: true },
    }),
    prisma.workout.findFirst({
      where: { userId },
      orderBy: { date: "desc" },
      select: { dayType: true, date: true },
    }),
    loadSprint(userId),
  ]);

  const visible = tasks.filter((t) => !t.done || (t.doneAt && isToday(t.doneAt)));
  const reviewedToday = recentlyReviewed.filter(
    (c) => c.lastReviewedAt && isToday(c.lastReviewedAt),
  ).length;

  // Progress = tasks + auto items. "Clear the review queue" counts as one
  // item on days it applies (cards were due or reviews happened).
  const hasReviewItem = dueCards > 0 || reviewedToday > 0;
  const reviewDone = hasReviewItem && dueCards === 0;

  // 6-day PPL: today's workout is always one progress item.
  const workoutDoneToday = !!lastWorkout && isToday(lastWorkout.date);
  const todayDayType = workoutDoneToday
    ? lastWorkout!.dayType
    : nextDayType(lastWorkout?.dayType ?? null);

  const doneCount =
    visible.filter((t) => t.done).length +
    (reviewDone ? 1 : 0) +
    (workoutDoneToday ? 1 : 0) +
    (sprint.todayComplete ? 1 : 0);
  const totalCount = visible.length + (hasReviewItem ? 1 : 0) + 1 + 1;

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="font-mono text-xs uppercase tracking-widest text-muted">
          {formatTodayLong()}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">
          Today
        </h1>
      </header>

      <TodayProgress done={doneCount} total={totalCount} />

      <Link
        href={workoutDoneToday ? "/fitness" : `/fitness/log?type=${todayDayType}`}
        className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
          workoutDoneToday
            ? "border-border bg-surface"
            : "border-amber/40 bg-amber-soft hover:border-amber/70"
        }`}
      >
        <div className="flex items-center gap-3">
          {workoutDoneToday ? (
            <span className="text-good" aria-hidden="true">✓</span>
          ) : (
            <span className="text-amber" aria-hidden="true">●</span>
          )}
          <div>
            <p className="text-sm font-medium">
              {PPL_LABEL[todayDayType]} day{workoutDoneToday ? " done" : ""}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {workoutDoneToday
                ? `Tomorrow: ${PPL_LABEL[nextDayType(todayDayType)]}`
                : "Today's workout from your PPL rotation"}
            </p>
          </div>
        </div>
        {!workoutDoneToday && (
          <span className="font-mono text-sm text-amber">Log →</span>
        )}
      </Link>

      {hasReviewItem && (
        <Link
          href="/study/review"
          className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
            dueCards > 0
              ? "border-amber/40 bg-amber-soft hover:border-amber/70"
              : "border-border bg-surface"
          }`}
        >
          <div className="flex items-center gap-3">
            {dueCards === 0 ? (
              <span className="text-good" aria-hidden="true">✓</span>
            ) : (
              <span className="text-amber" aria-hidden="true">●</span>
            )}
            <div>
              <p className="text-sm font-medium">
                {dueCards > 0 ? "Review flashcards" : "Reviews done"}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {dueCards > 0
                  ? `${dueCards} card${dueCards === 1 ? "" : "s"} due today`
                  : `${reviewedToday} reviewed today`}
              </p>
            </div>
          </div>
          {dueCards > 0 && (
            <span className="font-mono text-sm text-amber">Review →</span>
          )}
        </Link>
      )}

      <Link
        href="/posting"
        className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
          sprint.todayComplete
            ? "border-border bg-surface"
            : "border-amber/40 bg-amber-soft hover:border-amber/70"
        }`}
      >
        <div className="flex items-center gap-3">
          {sprint.todayComplete ? (
            <span className="text-good" aria-hidden="true">✓</span>
          ) : (
            <span className="text-amber" aria-hidden="true">●</span>
          )}
          <div>
            <p className="text-sm font-medium">
              Posting sprint
              {sprint.todayFacts.isRestDay && (
                <span className="text-muted"> · rest day</span>
              )}
            </p>
            <p className="mt-0.5 font-mono text-xs tabular-nums text-muted">
              {sprint.streak}d streak · {sprint.todayFacts.postsCount >= 1 ? "posted" : "no post"} ·{" "}
              {sprint.todayFacts.repliesCount}/{sprint.config.dailyReplyTarget} replies · wk{" "}
              {sprint.weekPosts}/{sprint.config.weeklyPostTarget}
              {sprint.inboxCount > 0 && ` · ${sprint.inboxCount} inbox`}
            </p>
          </div>
        </div>
        {!sprint.todayComplete && (
          <span className="font-mono text-sm text-amber">Log →</span>
        )}
      </Link>

      <TaskList
        initial={visible.map((t) => ({
          id: t.id,
          title: t.title,
          important: t.important,
          done: t.done,
        }))}
      />
    </div>
  );
}
