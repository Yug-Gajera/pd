"use client";

import { useCallback, useState } from "react";
import { TodayCard } from "./today-card";
import { MaterialInbox } from "./material-inbox";
import { ParkedIdeas } from "./parked-ideas";
import type { MaterialItem, IdeaItem, Prefill } from "./types";

// Owns the one piece of state shared across the interactive sections: the
// "Use this material" prefill handed from the inbox to the post form. The grid
// is server-rendered and passed straight through as `grid`.
export function PostingBoard({
  postsCount,
  repliesCount,
  isRestDay,
  dailyReplyTarget,
  materials,
  ideas,
  grid,
}: {
  postsCount: number;
  repliesCount: number;
  isRestDay: boolean;
  dailyReplyTarget: number;
  materials: MaterialItem[];
  ideas: IdeaItem[];
  grid: React.ReactNode;
}) {
  // A fresh object per "Use" so TodayCard sees an identity change even when the
  // same material text is reused.
  const [prefill, setPrefill] = useState<Prefill>(null);
  const onUse = useCallback((item: MaterialItem) => {
    setPrefill({ body: item.body, materialId: item.id });
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <TodayCard
        postsCount={postsCount}
        repliesCount={repliesCount}
        isRestDay={isRestDay}
        dailyReplyTarget={dailyReplyTarget}
        prefill={prefill}
      />
      {grid}
      <MaterialInbox initial={materials} onUse={onUse} />
      <ParkedIdeas initial={ideas} />
    </div>
  );
}
