// SM-2 spaced repetition (Anki-style, day granularity).
// Shared by the server action (reschedule) and the review UI (interval previews).

export type Rating = "again" | "hard" | "good" | "easy";

export type Sm2State = {
  ease: number; // ease factor, floor 1.3
  interval: number; // days
  reps: number; // consecutive successful reviews
};

export type Sm2Result = Sm2State & { dueInDays: number };

const MIN_EASE = 1.3;

export function sm2(state: Sm2State, rating: Rating): Sm2Result {
  const { ease, interval, reps } = state;

  switch (rating) {
    case "again":
      // Lapse: back to learning, card stays in today's queue.
      return {
        ease: Math.max(MIN_EASE, ease - 0.2),
        interval: 0,
        reps: 0,
        dueInDays: 0,
      };
    case "hard": {
      const next = reps === 0 ? 1 : Math.max(interval + 1, Math.round(interval * 1.2));
      return {
        ease: Math.max(MIN_EASE, ease - 0.15),
        interval: next,
        reps: reps + 1,
        dueInDays: next,
      };
    }
    case "good": {
      const next = reps === 0 ? 1 : reps === 1 ? 6 : Math.round(interval * ease);
      return { ease, interval: next, reps: reps + 1, dueInDays: next };
    }
    case "easy": {
      const next =
        reps === 0 ? 4 : Math.max(interval + 1, Math.round(interval * ease * 1.3));
      return { ease: ease + 0.15, interval: next, reps: reps + 1, dueInDays: next };
    }
  }
}

export function previewLabel(state: Sm2State, rating: Rating): string {
  const days = sm2(state, rating).dueInDays;
  if (days === 0) return "today";
  if (days === 1) return "1d";
  if (days < 30) return `${days}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}
