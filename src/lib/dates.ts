// All "today" logic runs in one app timezone so the day doesn't shift
// between your phone, laptop and Vercel's UTC servers.
const TZ = process.env.APP_TIMEZONE ?? "Asia/Kolkata";

export function ymdInTz(date: Date, tz: string = TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(date);
}

export function isToday(date: Date): boolean {
  return ymdInTz(date) === ymdInTz(new Date());
}

export function todayYmd(): string {
  return ymdInTz(new Date());
}

/** UTC midnight for a calendar day — how flashcard due dates are stored. */
export function ymdToUtcDate(ymd: string): Date {
  return new Date(`${ymd}T00:00:00Z`);
}

/** Upper bound for "due today or earlier" queries against ymd-stored dues. */
export function endOfTodayUtc(): Date {
  return new Date(`${todayYmd()}T23:59:59.999Z`);
}

export function dueDateAfterDays(days: number): Date {
  const d = new Date(`${todayYmd()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function formatTodayLong(): string {
  return new Date().toLocaleDateString("en-GB", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
