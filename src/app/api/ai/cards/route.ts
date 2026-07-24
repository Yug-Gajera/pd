import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateFlashcards } from "@/lib/ai";

export const maxDuration = 300;

export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not set — add it to .env to use AI features." },
      { status: 500 },
    );
  }

  const body = await req.json();
  const { topicId, notes } = body ?? {};
  if (!topicId) {
    return NextResponse.json({ error: "Missing topicId" }, { status: 400 });
  }

  const topic = await prisma.topic.findFirst({
    where: { id: topicId, userId },
    include: { subject: true },
  });
  if (!topic) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  try {
    const cards = await generateFlashcards({
      subjectName: topic.subject.name,
      topicName: topic.name,
      syllabusContext: topic.subject.syllabus ?? undefined,
      notes: notes?.trim() || undefined,
    });
    return NextResponse.json(cards);
  } catch (err) {
    console.error("card generation failed", err);
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Anthropic API: ${err.message}` },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { error: "Card generation failed — try again." },
      { status: 502 },
    );
  }
}
