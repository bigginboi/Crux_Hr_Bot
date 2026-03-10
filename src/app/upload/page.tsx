"use client";

import { useState, useRef, useCallback, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import ScoreRing from "@/components/ScoreRing";

type Step = "upload" | "match" | "review";

interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: { title: string; company: string; duration: string; description: string }[];
  education: { degree: string; institution: string; year: string }[];
  projects: { name: string; description: string; technologies: string[] }[];
  certifications: string[];
  summary: string;
}

interface MatchResult {
  skillMatchScore: number;
  experienceMatchScore: number;
  missingSkills: string[];
  overallFitScore: number;
  reasoning: string;
  strengths: string[];
  weaknesses: string[];
}

interface Candidate {
  id: string;
  name: string;
  parsedResume: ParsedResume;
  matchResult: MatchResult | null;
  questions: { id: number; question: string; type: string; difficulty: string }[];
  status: string;
}

export default function UploadPage() {
  return (
    <Suspense fallback={<><Navbar /><div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}><div style={{ width: 32, height: 32, border: "3px solid var(--border-subtle)", borderTopColor: "var(--brand-primary)", borderRadius: "50%" }} className="animate-spin" /></div></>}>
      <UploadPageContent />
    </Suspense>
  );
}

function UploadPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialCandidateId = searchParams.get("candidateId");
  const initialStep = (searchParams.get("step") as Step) || "upload";

  const [step, setStep] = useState<Step>(initialStep);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  // If we have a candidateId from URL, load the candidate
  useEffect(() => {
    if (initialCandidateId) {
      fetch(`/api/candidates/${initialCandidateId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.candidate) {
            setCandidate(data.candidate);
            if (data.candidate.matchResult) {
              setMatchResult(data.candidate.matchResult);
            }
          }
        });
    }
  }, [initialCandidateId]);

  // Upload handler
  const handleUpload = useCallback(async (file: File) => {
    setError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append("resume", file);

    try {
      const res = await fetch("/api/upload-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setCandidate(data.candidate);
      setStep("match");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }, []);

  // Match handler
  const handleMatch = async () => {
    if (!candidate || !jobDescription.trim()) return;
    setError(null);
    setMatching(true);

    try {
      const res = await fetch("/api/match-jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: candidate.id,
          jobDescription: jobDescription.trim(),
          jobTitle: jobTitle.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setMatchResult(data.matchResult);

      // Now generate questions
      setGeneratingQuestions(true);
      const qRes = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: candidate.id }),
      });

      const qData = await qRes.json();
      if (!qRes.ok) throw new Error(qData.error);

      setCandidate((prev) =>
        prev
          ? { ...prev, questions: qData.questions, status: "interview-ready", matchResult: data.matchResult }
          : null
      );
      setStep("review");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Matching failed");
    } finally {
      setMatching(false);
      setGeneratingQuestions(false);
    }
  };

  // Drop handlers
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleUpload(file);
    },
    [handleUpload]
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
  };

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}>
        {/* Step indicator */}
        <div
          className="fade-in-up"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 32,
          }}
        >
          {[
            { key: "upload", label: "Upload Resume", num: 1 },
            { key: "match", label: "Match JD", num: 2 },
            { key: "review", label: "Review & Interview", num: 3 },
          ].map((s, i) => (
            <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 600,
                  background:
                    step === s.key
                      ? "var(--brand-primary)"
                      : ["match", "review"].indexOf(step) > ["upload", "match", "review"].indexOf(s.key)
                      ? "var(--brand-green)"
                      : "var(--bg-secondary)",
                  color:
                    step === s.key || ["match", "review"].indexOf(step) > ["upload", "match", "review"].indexOf(s.key)
                      ? "white"
                      : "var(--text-muted)",
                  transition: "all 300ms var(--ease-out-expo)",
                }}
              >
                {["match", "review"].indexOf(step) > ["upload", "match", "review"].indexOf(s.key) ? "✓" : s.num}
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: step === s.key ? 500 : 400,
                  color: step === s.key ? "var(--text-main)" : "var(--text-muted)",
                }}
              >
                {s.label}
              </span>
              {i < 2 && (
                <div
                  style={{
                    width: 40,
                    height: 1,
                    background: "var(--border-subtle)",
                    margin: "0 4px",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div
            className="zoom-in-95"
            style={{
              padding: "12px 16px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: 8,
              color: "#dc2626",
              fontSize: 14,
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            {error}
            <button
              onClick={() => setError(null)}
              style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#dc2626" }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Step 1: Upload */}
        {step === "upload" && (
          <div className="fade-in-up">
            <div className="card" style={{ padding: 32 }}>
              <h2 style={{ fontSize: 20, fontWeight: 500, marginBottom: 4 }}>
                Upload Candidate Resume
              </h2>
              <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 24 }}>
                Upload a PDF or DOCX resume. Our AI will parse and extract structured data.
              </p>

              <div
                className={`upload-zone ${dragging ? "dragging" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? (
                  <div>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        border: "3px solid var(--border-subtle)",
                        borderTopColor: "var(--brand-primary)",
                        borderRadius: "50%",
                        margin: "0 auto 16px",
                      }}
                      className="animate-spin"
                    />
                    <p style={{ fontWeight: 500 }}>
                      Processing resume with AI...
                    </p>
                    <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 4 }}>
                      Extracting skills, experience, education, and more
                    </p>
                  </div>
                ) : (
                  <div>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 12,
                        background: "var(--bg-secondary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        margin: "0 auto 16px",
                      }}
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="var(--brand-primary)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <p style={{ fontWeight: 500, marginBottom: 4 }}>
                      Drop your resume here or{" "}
                      <span style={{ color: "var(--brand-primary)", textDecoration: "underline" }}>
                        browse
                      </span>
                    </p>
                    <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
                      PDF or DOCX • Max 10MB
                    </p>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc"
                onChange={handleFileSelect}
                style={{ display: "none" }}
              />
            </div>
          </div>
        )}

        {/* Step 2: Match JD */}
        {step === "match" && candidate && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Parsed Resume Preview */}
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span className="badge badge-green">✓ Parsed</span>
                  </div>
                  <h2 style={{ fontSize: 20, fontWeight: 500 }}>
                    {candidate.parsedResume?.name || candidate.name}
                  </h2>
                  <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
                    {candidate.parsedResume?.email} {candidate.parsedResume?.phone ? `• ${candidate.parsedResume.phone}` : ""}
                  </p>
                </div>
              </div>

              {candidate.parsedResume?.summary && (
                <p style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 16, lineHeight: 1.6 }}>
                  {candidate.parsedResume.summary}
                </p>
              )}

              {/* Skills */}
              {candidate.parsedResume?.skills && candidate.parsedResume.skills.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                    Skills
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {candidate.parsedResume.skills.map((s, i) => (
                      <span key={i} className="badge badge-blue">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience */}
              {candidate.parsedResume?.experience && candidate.parsedResume.experience.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                    Experience
                  </div>
                  {candidate.parsedResume.experience.map((exp, i) => (
                    <div key={i} style={{ padding: "8px 0", borderBottom: i < candidate.parsedResume!.experience.length - 1 ? "1px solid var(--border-subtle)" : "none" }}>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{exp.title}</div>
                      <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                        {exp.company} • {exp.duration}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Education */}
              {candidate.parsedResume?.education && candidate.parsedResume.education.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                    Education
                  </div>
                  {candidate.parsedResume.education.map((edu, i) => (
                    <div key={i} style={{ fontSize: 14 }}>
                      <span style={{ fontWeight: 500 }}>{edu.degree}</span>
                      <span style={{ color: "var(--text-muted)" }}> — {edu.institution} ({edu.year})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* JD Input */}
            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 4 }}>
                Job Description
              </h2>
              <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 16 }}>
                Paste or type the job description to match against this candidate&apos;s resume.
              </p>

              <input
                type="text"
                className="input"
                placeholder="Job Title (e.g. Senior React Developer)"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                style={{ marginBottom: 12 }}
              />

              <textarea
                className="input"
                placeholder="Paste the full job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={10}
                style={{
                  resize: "vertical",
                  minHeight: 180,
                  lineHeight: 1.6,
                  marginBottom: 16,
                }}
              />

              <button
                className="btn-primary"
                onClick={handleMatch}
                disabled={matching || generatingQuestions || !jobDescription.trim()}
                style={{
                  width: "100%",
                  padding: "12px 20px",
                  opacity: matching || generatingQuestions || !jobDescription.trim() ? 0.6 : 1,
                }}
              >
                {matching ? (
                  <>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        border: "2px solid rgba(255,255,255,0.3)",
                        borderTopColor: "white",
                        borderRadius: "50%",
                      }}
                      className="animate-spin"
                    />
                    Analyzing Match...
                  </>
                ) : generatingQuestions ? (
                  <>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        border: "2px solid rgba(255,255,255,0.3)",
                        borderTopColor: "white",
                        borderRadius: "50%",
                      }}
                      className="animate-spin"
                    />
                    Generating Interview Questions...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    Match & Generate Questions
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Review */}
        {step === "review" && candidate && matchResult && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Match Results */}
            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: 20 }}>
                Match Analysis
              </h2>

              <div style={{ display: "flex", gap: 32, alignItems: "flex-start", marginBottom: 24 }}>
                <ScoreRing score={matchResult.overallFitScore} size={120} strokeWidth={8} label="Overall Fit" />

                <div style={{ flex: 1 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
                        Skill Match
                      </div>
                      <div className="progress-bar" style={{ marginBottom: 4 }}>
                        <div className="progress-bar-fill" style={{ width: `${matchResult.skillMatchScore}%` }} />
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{matchResult.skillMatchScore}%</span>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
                        Experience Match
                      </div>
                      <div className="progress-bar" style={{ marginBottom: 4 }}>
                        <div className="progress-bar-fill" style={{ width: `${matchResult.experienceMatchScore}%` }} />
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{matchResult.experienceMatchScore}%</span>
                    </div>
                  </div>

                  <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6 }}>
                    {matchResult.reasoning}
                  </p>
                </div>
              </div>

              {/* Strengths & Weaknesses */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                    Strengths
                  </div>
                  {matchResult.strengths.map((s, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, alignItems: "flex-start", marginBottom: 4, fontSize: 14 }}>
                      <span style={{ color: "var(--brand-green)", marginTop: 2 }}>✓</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                    Missing Skills
                  </div>
                  {matchResult.missingSkills.map((s, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, alignItems: "flex-start", marginBottom: 4, fontSize: 14 }}>
                      <span style={{ color: "var(--brand-red)", marginTop: 2 }}>✕</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Generated Questions */}
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 style={{ fontSize: 18, fontWeight: 500 }}>
                  Interview Questions ({candidate.questions?.length || 0})
                </h2>
                <span className="badge badge-green">Ready for Interview</span>
              </div>

              <div className="stagger-children">
                {candidate.questions?.map((q, i) => (
                  <div
                    key={q.id}
                    style={{
                      padding: "12px 0",
                      borderBottom: i < (candidate.questions?.length || 0) - 1 ? "1px solid var(--border-subtle)" : "none",
                      display: "flex",
                      gap: 12,
                    }}
                  >
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background: "var(--bg-secondary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        flexShrink: 0,
                        marginTop: 2,
                      }}
                    >
                      {q.id}
                    </span>
                    <div>
                      <p style={{ fontSize: 14, lineHeight: 1.5 }}>{q.question}</p>
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <span className={`badge ${q.type === "technical" ? "badge-blue" : q.type === "behavioral" ? "badge-amber" : q.type === "skill-gap" ? "badge-red" : "badge-gray"}`}>
                          {q.type}
                        </span>
                        <span className="badge badge-gray">{q.difficulty}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Start Interview Button */}
            <button
              className="btn-primary"
              onClick={() => router.push(`/interview/${candidate.id}`)}
              style={{
                width: "100%",
                padding: "14px 24px",
                fontSize: 16,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
              Start Voice Interview
            </button>
          </div>
        )}
      </main>
    </>
  );
}
