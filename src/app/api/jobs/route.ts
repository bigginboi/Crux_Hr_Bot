import { NextRequest, NextResponse } from "next/server";
import { getJobs, saveJob, type Job } from "@/lib/db";
import { v4 as uuidv4 } from "uuid";

export async function GET() {
  try {
    const jobs = getJobs();
    return NextResponse.json({ jobs });
  } catch (error: unknown) {
    console.error("Error fetching jobs:", error);
    return NextResponse.json(
      { error: "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description } = body;

    if (!title || !description) {
      return NextResponse.json(
        { error: "title and description are required" },
        { status: 400 }
      );
    }

    const job: Job = {
      id: uuidv4(),
      title,
      description,
      requirements: [],
      createdAt: new Date().toISOString(),
    };

    saveJob(job);
    return NextResponse.json({ success: true, job });
  } catch (error: unknown) {
    console.error("Error creating job:", error);
    return NextResponse.json(
      { error: "Failed to create job" },
      { status: 500 }
    );
  }
}
