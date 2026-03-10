import { NextRequest, NextResponse } from "next/server";
import { writeFileSync } from "fs";
import { v4 as uuidv4 } from "uuid";
import { extractText } from "@/lib/parser";
import { parseResume } from "@/lib/ai";
import { saveCandidate, getResumePath, type Candidate } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("resume") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No resume file uploaded" },
        { status: 400 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["pdf", "docx", "doc"].includes(ext)) {
      return NextResponse.json(
        { error: "Please upload a PDF or DOCX file" },
        { status: 400 }
      );
    }

    const candidateId = uuidv4();
    const filename = `${candidateId}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Save file
    writeFileSync(getResumePath(filename), buffer);

    // Extract text
    const text = await extractText(buffer, file.name);

    // Parse with AI
    const parsedResume = await parseResume(text);

    // Create candidate record
    const candidate: Candidate = {
      id: candidateId,
      name: parsedResume.name || "Unknown",
      email: parsedResume.email || "",
      phone: parsedResume.phone || "",
      resumeFile: filename,
      parsedResume,
      jobId: null,
      matchResult: null,
      questions: [],
      answers: [],
      evaluations: [],
      finalScore: null,
      recommendation: null,
      strengths: [],
      weaknesses: [],
      status: "parsed",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveCandidate(candidate);

    return NextResponse.json({
      success: true,
      candidate,
    });
  } catch (error: unknown) {
    console.error("Upload error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process resume";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
