import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

// Server-only. Reads ANTHROPIC_API_KEY from the environment.
const client = new Anthropic();

const MODEL = "claude-opus-4-8";

export const PlanSchema = z.object({
  topics: z.array(
    z.object({
      name: z.string(),
      week: z.number().int(),
    }),
  ),
});
export type GeneratedPlan = z.infer<typeof PlanSchema>;

export const CardsSchema = z.object({
  cards: z.array(
    z.object({
      front: z.string(),
      back: z.string(),
    }),
  ),
});
export type GeneratedCards = z.infer<typeof CardsSchema>;

export async function generateStudyPlan(input: {
  subjectName: string;
  syllabus: string;
  semesterStart: string; // YYYY-MM-DD
  semesterEnd: string;
  examDate?: string;
}): Promise<GeneratedPlan> {
  const weeks = Math.max(
    1,
    Math.ceil(
      (new Date(input.semesterEnd).getTime() - new Date(input.semesterStart).getTime()) /
        (7 * 24 * 60 * 60 * 1000),
    ),
  );

  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    system:
      "You turn raw university syllabus text into a structured, realistic week-by-week study plan. " +
      "Extract concrete, reviewable topics (one unit of studyable material each — not whole chapters " +
      "lumped together, not every bullet point split apart). Preserve the syllabus's own ordering and " +
      "terminology. Assign each topic a week number so coverage is spread sensibly across the semester, " +
      "front-loaded enough to finish before the exam with revision time left.",
    messages: [
      {
        role: "user",
        content: `Subject: ${input.subjectName}
Semester: ${input.semesterStart} to ${input.semesterEnd} (${weeks} weeks, week 1 starts ${input.semesterStart})
${input.examDate ? `Exam date: ${input.examDate} — all topics must be scheduled to finish at least a week before this, leaving the remaining weeks for revision.` : "No exam date given — spread topics across the full semester."}

Raw syllabus text:
"""
${input.syllabus}
"""

Produce the topic list with a week number (1-${weeks}) for each topic.`,
      },
    ],
    output_config: { format: zodOutputFormat(PlanSchema) },
  });

  if (!response.parsed_output) throw new Error("Model returned no parseable plan");
  return response.parsed_output;
}

export async function generateFlashcards(input: {
  subjectName: string;
  topicName: string;
  syllabusContext?: string;
  notes?: string;
}): Promise<GeneratedCards> {
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    system:
      "You write active-recall flashcards for spaced repetition. Each card tests exactly one fact, " +
      "definition, distinction, or step — atomic, unambiguous, answerable in a sentence or two. " +
      "Fronts are precise questions (never 'explain everything about X'); backs are the complete " +
      "minimal answer. Prefer 8-15 cards covering the topic's core; skip filler.",
    messages: [
      {
        role: "user",
        content: `Subject: ${input.subjectName}
Topic: ${input.topicName}
${input.notes ? `\nMy notes on this topic:\n"""\n${input.notes}\n"""\nBase the cards primarily on these notes.` : ""}
${input.syllabusContext ? `\nSyllabus context for this subject:\n"""\n${input.syllabusContext.slice(0, 4000)}\n"""` : ""}

Generate flashcards for this topic.`,
      },
    ],
    output_config: { format: zodOutputFormat(CardsSchema) },
  });

  if (!response.parsed_output) throw new Error("Model returned no parseable cards");
  return response.parsed_output;
}
