import { NextRequest, NextResponse } from "next/server";
import { matchJdCv } from "@/lib/ai";
import { getCandidate, saveCandidate, getJob, saveJob } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { candidateId, jobDescription, jobTitle } = body;

    if (!candidateId || !jobDescription) {
      return NextResponse.json(
        { error: "candidateId and jobDescription are required" },
        { status: 400 }
      );
    }

    const candidate = getCandidate(candidateId);
    if (!candidate || !candidate.parsedResume) {
      return NextResponse.json(
        { error: "Candidate not found or resume not parsed" },
        { status: 404 }
      );
    }

    // Save job description
    const jobId = uuidv4();
    saveJob({
      id: jobId,
      title: jobTitle || "Untitled Position",
      description: jobDescription,
      requirements: [],
      createdAt: new Date().toISOString(),
    });

    // Match JD with CV
    const matchResult = await matchJdCv(jobDescription, candidate.parsedResume);

    // Update candidate
    candidate.jobId = jobId;
    candidate.matchResult = matchResult;
    candidate.status = "matched";
    saveCandidate(candidate);

    return NextResponse.json({
      success: true,
      matchResult,
      jobId,
    });
  } catch (error: unknown) {
    console.error("Match error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to match JD with CV";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
