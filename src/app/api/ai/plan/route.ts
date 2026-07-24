import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/lib/auth";
import { generateStudyPlan } from "@/lib/ai";

export const maxDuration = 300; // plan generation can take a while

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not set — add it to .env to use AI features." },
      { status: 500 },
    );
  }

  const body = await req.json();
  const { subjectName, syllabus, semesterStart, semesterEnd, examDate } = body ?? {};
  if (!subjectName?.trim() || !syllabus?.trim() || !semesterStart || !semesterEnd) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  try {
    const plan = await generateStudyPlan({
      subjectName: subjectName.trim(),
      syllabus,
      semesterStart,
      semesterEnd,
      examDate: examDate || undefined,
    });
    return NextResponse.json(plan);
  } catch (err) {
    console.error("plan generation failed", err);
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Anthropic API: ${err.message}` },
        { status: 502 },
      );
    }
    return NextResponse.json(
      { error: "Plan generation failed — try again." },
      { status: 502 },
    );
  }
}
