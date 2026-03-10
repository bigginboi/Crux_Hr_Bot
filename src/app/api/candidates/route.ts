import { NextResponse } from "next/server";
import { getCandidates } from "@/lib/db";

export async function GET() {
  try {
    const candidates = getCandidates();
    return NextResponse.json({ candidates });
  } catch (error: unknown) {
    console.error("Error fetching candidates:", error);
    return NextResponse.json(
      { error: "Failed to fetch candidates" },
      { status: 500 }
    );
  }
}
