import { prisma } from "@/lib/prisma";
import { todayYmd, ymdToUtcDate } from "@/lib/dates";
import {
  addDaysYmd,
  buildGrid,
  currentStreak,
  dayKey,
  dayNumber,
  isDayComplete,
  weekNumber,
  weekPosts,
  type DayFacts,
  type GridCell,
} from "@/lib/posting";

export type SprintConfig = {
  startDate: string;
  weeks: number;
  weeklyPostTarget: number;
  dailyReplyTarget: number;
};

export type SprintSnapshot = {
  today: string;
  config: SprintConfig;
  todayFacts: DayFacts;
  todayComplete: boolean;
  streak: number;
  week: number;
  dayNo: number;
  weekPosts: number;
  cells: GridCell[];
  inboxCount: number;
};

/**
 * Config is created lazily on first load with the sprint starting today — the
 * equivalent of the spec's "seed via migration" given this repo uses
 * `prisma db push` rather than SQL migration/seed files.
 */
export async function ensureSprintConfig(userId: string) {
  const existing = await prisma.sprintConfig.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.sprintConfig.create({
    data: { userId, startDate: ymdToUtcDate(todayYmd()) },
  });
}

export async function loadSprint(userId: string): Promise<SprintSnapshot> {
  const config = await ensureSprintConfig(userId);
  const today = todayYmd();
  const startYmd = dayKey(config.startDate);
  const endYmd = addDaysYmd(startYmd, config.weeks * 7 - 1);

  const [days, inboxCount] = await Promise.all([
    prisma.postingDay.findMany({
      where: {
        userId,
        date: { gte: ymdToUtcDate(startYmd), lte: ymdToUtcDate(endYmd) },
      },
      select: { date: true, postsCount: true, repliesCount: true, isRestDay: true },
    }),
    prisma.rawMaterial.count({ where: { userId, status: "INBOX" } }),
  ]);

  const map = new Map<string, DayFacts>();
  for (const d of days) {
    map.set(dayKey(d.date), {
      postsCount: d.postsCount,
      repliesCount: d.repliesCount,
      isRestDay: d.isRestDay,
    });
  }

  const todayFacts = map.get(today) ?? {
    postsCount: 0,
    repliesCount: 0,
    isRestDay: false,
  };
  const week = weekNumber(startYmd, today, config.weeks);

  return {
    today,
    config: {
      startDate: startYmd,
      weeks: config.weeks,
      weeklyPostTarget: config.weeklyPostTarget,
      dailyReplyTarget: config.dailyReplyTarget,
    },
    todayFacts,
    todayComplete: isDayComplete(todayFacts, config.dailyReplyTarget),
    streak: currentStreak(map, config.dailyReplyTarget, startYmd, today),
    week,
    dayNo: Math.min(dayNumber(startYmd, today), config.weeks * 7),
    weekPosts: weekPosts(map, startYmd, week),
    cells: buildGrid(map, config.dailyReplyTarget, startYmd, today, config.weeks),
    inboxCount,
  };
}
