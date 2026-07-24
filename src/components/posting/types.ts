import type { MaterialSource } from "@/generated/prisma/enums";

export type MaterialItem = {
  id: string;
  source: MaterialSource;
  body: string;
};

export type IdeaItem = {
  id: string;
  idea: string;
  whyTempting: string | null;
};

/** Set when the user hits "Use" on a material — prefills the post form. */
export type Prefill = { body: string; materialId: string } | null;
