import { NextRequest, NextResponse } from "next/server";
import { generateQuestions } from "@/lib/ai";
import { getCandidate, getJob, saveCandidate } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { candidateId } = body;

    if (!candidateId) {
      return NextResponse.json(
        { error: "candidateId is required" },
        { status: 400 }
      );
    }

    const candidate = getCandidate(candidateId);
    if (!candidate || !candidate.parsedResume || !candidate.matchResult) {
      return NextResponse.json(
        { error: "Candidate not found, or resume/match not completed" },
        { status: 404 }
      );
    }

    const job = candidate.jobId ? getJob(candidate.jobId) : null;
    if (!job) {
      return NextResponse.json(
        { error: "Job description not found" },
        { status: 404 }
      );
    }

    const questions = await generateQuestions(
      job.description,
      candidate.parsedResume,
      candidate.matchResult
    );

    candidate.questions = questions;
    candidate.status = "interview-ready";
    saveCandidate(candidate);

    return NextResponse.json({
      success: true,
      questions,
    });
  } catch (error: unknown) {
    console.error("Question generation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate interview questions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
