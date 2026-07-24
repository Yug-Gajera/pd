// Posting-sprint derived logic. Pure functions only — no DB, no React — so the
// same rules run on the server (pages) and can be reasoned about in isolation.
// All dates are calendar days in the app timezone, passed around as `ymd`
// strings ("2026-07-24"); see @/lib/dates for how they're produced/stored.

export type CellState = "complete" | "incomplete" | "rest" | "future";

export type GridCell = {
  ymd: string;
  /** 1-based day of the sprint. */
  dayNumber: number;
  /** 1-based sprint week. */
  week: number;
  state: CellState;
  isToday: boolean;
};

export type DayFacts = {
  postsCount: number;
  repliesCount: number;
  isRestDay: boolean;
};

/** The ymd key for a stored PostingDay/Post date (UTC midnight of the day). */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Add (or subtract) calendar days to a ymd. UTC math, but only the date part
 *  is ever read back, so it's DST-safe for pure calendar arithmetic. */
export function addDaysYmd(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetweenYmd(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function isDayComplete(day: DayFacts, dailyReplyTarget: number): boolean {
  return (
    day.isRestDay ||
    (day.postsCount >= 1 && day.repliesCount >= dailyReplyTarget)
  );
}

/** floor(days since start / 7) + 1, capped at `weeks`, floored at 1. */
export function weekNumber(startYmd: string, todayYmd: string, weeks: number): number {
  const diff = daysBetweenYmd(startYmd, todayYmd);
  if (diff < 0) return 1;
  return Math.min(Math.floor(diff / 7) + 1, weeks);
}

/** 1-based day of the sprint for today (floored at 1). */
export function dayNumber(startYmd: string, todayYmd: string): number {
  return Math.max(1, daysBetweenYmd(startYmd, todayYmd) + 1);
}

/**
 * Consecutive complete days counting back from today. Rest days pass through
 * without breaking or adding to the streak. Today counts if complete, but an
 * incomplete today does NOT break the streak (the day is still in progress) —
 * only a genuinely missed past day does.
 */
export function currentStreak(
  days: Map<string, DayFacts>,
  dailyReplyTarget: number,
  startYmd: string,
  todayYmd: string,
): number {
  let streak = 0;
  let cursor = todayYmd;
  let first = true;
  while (daysBetweenYmd(startYmd, cursor) >= 0) {
    const day = days.get(cursor);
    if (day?.isRestDay) {
      // pass through — neither breaks nor counts
    } else if (day && isDayComplete(day, dailyReplyTarget)) {
      streak += 1;
    } else if (!first) {
      break; // a missed past day ends the streak
    }
    // else: incomplete today, still in progress — skip without breaking
    first = false;
    cursor = addDaysYmd(cursor, -1);
  }
  return streak;
}

/** Posts published within a given sprint week (sum of postsCount). */
export function weekPosts(
  days: Map<string, DayFacts>,
  startYmd: string,
  week: number,
): number {
  let sum = 0;
  const base = (week - 1) * 7;
  for (let i = base; i < base + 7; i++) {
    const day = days.get(addDaysYmd(startYmd, i));
    if (day) sum += day.postsCount;
  }
  return sum;
}

/** The full weeks×7 grid, one cell per day of the sprint. */
export function buildGrid(
  days: Map<string, DayFacts>,
  dailyReplyTarget: number,
  startYmd: string,
  todayYmd: string,
  weeks: number,
): GridCell[] {
  const cells: GridCell[] = [];
  const total = weeks * 7;
  for (let i = 0; i < total; i++) {
    const ymd = addDaysYmd(startYmd, i);
    const day = days.get(ymd);
    let state: CellState;
    if (daysBetweenYmd(todayYmd, ymd) > 0) state = "future";
    else if (day?.isRestDay) state = "rest";
    else if (day && isDayComplete(day, dailyReplyTarget)) state = "complete";
    else state = "incomplete";
    cells.push({
      ymd,
      dayNumber: i + 1,
      week: Math.floor(i / 7) + 1,
      state,
      isToday: ymd === todayYmd,
    });
  }
  return cells;
}
