import { NextRequest, NextResponse } from "next/server";
import {
  evaluateAnswer,
  generateFinalScore,
} from "@/lib/ai";
import {
  getCandidate,
  getJob,
  saveCandidate,
  type InterviewAnswer,
} from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { candidateId, answers } = body as {
      candidateId: string;
      answers: InterviewAnswer[];
    };

    if (!candidateId || !answers || answers.length === 0) {
      return NextResponse.json(
        { error: "candidateId and answers are required" },
        { status: 400 }
      );
    }

    const candidate = getCandidate(candidateId);
    if (!candidate || !candidate.parsedResume) {
      return NextResponse.json(
        { error: "Candidate not found" },
        { status: 404 }
      );
    }

    const job = candidate.jobId ? getJob(candidate.jobId) : null;
    const jdText = job?.description || "";
    const resumeContext = candidate.parsedResume.summary || "";

    // Evaluate each answer
    const evaluations = [];
    for (const answer of answers) {
      const evaluation = await evaluateAnswer(
        answer.question,
        answer.transcript,
        jdText,
        resumeContext
      );
      evaluation.questionId = answer.questionId;
      evaluations.push(evaluation);
    }

    // Save answers and evaluations
    candidate.answers = answers;
    candidate.evaluations = evaluations;
    candidate.status = "evaluated";

    // Generate final score
    if (candidate.matchResult) {
      const finalResult = await generateFinalScore(
        candidate.matchResult,
        evaluations
      );
      candidate.finalScore = finalResult.finalScore;
      candidate.recommendation = finalResult.recommendation;
      candidate.strengths = finalResult.strengths;
      candidate.weaknesses = finalResult.weaknesses;
    }

    saveCandidate(candidate);

    return NextResponse.json({
      success: true,
      evaluations,
      finalScore: candidate.finalScore,
      recommendation: candidate.recommendation,
      strengths: candidate.strengths,
      weaknesses: candidate.weaknesses,
    });
  } catch (error: unknown) {
    console.error("Evaluation error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to evaluate answers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
