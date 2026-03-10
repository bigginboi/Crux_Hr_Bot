"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import ScoreRing from "@/components/ScoreRing";

interface Evaluation {
  questionId: number;
  technicalKnowledge: number;
  clarity: number;
  problemSolving: number;
  communication: number;
  relevance: number;
  overallScore: number;
  reasoning: string;
}

interface CandidateData {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  parsedResume: {
    name: string;
    skills: string[];
    summary: string;
    experience: { title: string; company: string; duration: string; description: string }[];
    education: { degree: string; institution: string; year: string }[];
    projects: { name: string; description: string; technologies: string[] }[];
    certifications: string[];
  };
  matchResult: {
    skillMatchScore: number;
    experienceMatchScore: number;
    missingSkills: string[];
    overallFitScore: number;
    reasoning: string;
    strengths: string[];
    weaknesses: string[];
  } | null;
  questions: { id: number; question: string; type: string; difficulty: string }[];
  answers: { questionId: number; question: string; transcript: string; duration: number }[];
  evaluations: Evaluation[];
  finalScore: number | null;
  recommendation: string | null;
  strengths: string[];
  weaknesses: string[];
  createdAt: string;
}

export default function ScorecardPage() {
  const params = useParams();
  const router = useRouter();
  const candidateId = params.id as string;

  const [candidate, setCandidate] = useState<CandidateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "interview" | "resume">("overview");

  useEffect(() => {
    fetch(`/api/candidates/${candidateId}`)
      .then((res) => res.json())
      .then((data) => setCandidate(data.candidate || null))
      .catch(() => setCandidate(null))
      .finally(() => setLoading(false));
  }, [candidateId]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
          <div
            style={{
              width: 32,
              height: 32,
              border: "3px solid var(--border-subtle)",
              borderTopColor: "var(--brand-primary)",
              borderRadius: "50%",
            }}
            className="animate-spin"
          />
        </div>
      </>
    );
  }

  if (!candidate) {
    return (
      <>
        <Navbar />
        <div style={{ maxWidth: 600, margin: "60px auto", padding: "0 24px", textAlign: "center" }}>
          <div className="card" style={{ padding: 40 }}>
            <h2>Candidate Not Found</h2>
            <p style={{ color: "var(--text-muted)", marginTop: 8, marginBottom: 20 }}>
              This candidate may have been deleted.
            </p>
            <button className="btn-primary" onClick={() => router.push("/")}>
              Go to Dashboard
            </button>
          </div>
        </div>
      </>
    );
  }

  const getRecommendationStyle = (rec: string | null) => {
    switch (rec) {
      case "Shortlist":
        return { bg: "#dcfce7", color: "#15803d", icon: "🏆" };
      case "Consider":
        return { bg: "#fef3c7", color: "#d97706", icon: "🤔" };
      case "Reject":
        return { bg: "#fee2e2", color: "#dc2626", icon: "✕" };
      default:
        return { bg: "var(--bg-secondary)", color: "var(--text-muted)", icon: "—" };
    }
  };

  const recStyle = getRecommendationStyle(candidate.recommendation);
  const avgEvalScore =
    candidate.evaluations.length > 0
      ? Math.round(
          (candidate.evaluations.reduce((s, e) => s + e.overallScore, 0) /
            candidate.evaluations.length) *
            10
        )
      : 0;

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 1000, margin: "0 auto", padding: "32px 24px" }}>
        {/* Header */}
        <div className="fade-in-up" style={{ marginBottom: 24 }}>
          <button
            className="btn-secondary"
            onClick={() => router.push("/")}
            style={{ fontSize: 13, padding: "6px 12px", marginBottom: 16 }}
          >
            ← Back to Dashboard
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 600, marginBottom: 4 }}>
                {candidate.name}
              </h1>
              <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
                {candidate.email} {candidate.phone ? `• ${candidate.phone}` : ""}
              </p>
            </div>

            {candidate.recommendation && (
              <div
                style={{
                  padding: "12px 20px",
                  borderRadius: 12,
                  background: recStyle.bg,
                  color: recStyle.color,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontWeight: 600,
                  fontSize: 16,
                }}
              >
                <span>{recStyle.icon}</span>
                {candidate.recommendation}
              </div>
            )}
          </div>
        </div>

        {/* Score Cards Row */}
        {(candidate.matchResult || candidate.finalScore !== null) && (
          <div
            className="stagger-children"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
              marginBottom: 24,
            }}
          >
            {candidate.matchResult && (
              <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <ScoreRing score={candidate.matchResult.overallFitScore} size={90} strokeWidth={6} label="JD Match" />
              </div>
            )}

            {candidate.evaluations.length > 0 && (
              <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <ScoreRing score={avgEvalScore} size={90} strokeWidth={6} label="Interview" />
              </div>
            )}

            {candidate.finalScore !== null && (
              <div className="card" style={{ padding: 20, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <ScoreRing score={candidate.finalScore} size={90} strokeWidth={6} label="Final Score" />
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            gap: 2,
            marginBottom: 20,
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          {[
            { key: "overview", label: "Overview" },
            { key: "interview", label: "Interview Details" },
            { key: "resume", label: "Resume Data" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              style={{
                padding: "10px 20px",
                fontSize: 14,
                fontWeight: activeTab === tab.key ? 500 : 400,
                color: activeTab === tab.key ? "var(--text-main)" : "var(--text-muted)",
                background: "none",
                border: "none",
                borderBottom: activeTab === tab.key ? "2px solid var(--brand-primary)" : "2px solid transparent",
                cursor: "pointer",
                transition: "all 200ms var(--ease-out-expo)",
                marginBottom: -1,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Match Analysis */}
            {candidate.matchResult && (
              <div className="card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 16 }}>JD-CV Match Analysis</h3>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
                      Skill Match
                    </div>
                    <div className="progress-bar" style={{ marginBottom: 4 }}>
                      <div className="progress-bar-fill" style={{ width: `${candidate.matchResult.skillMatchScore}%` }} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{candidate.matchResult.skillMatchScore}%</span>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
                      Experience Match
                    </div>
                    <div className="progress-bar" style={{ marginBottom: 4 }}>
                      <div className="progress-bar-fill" style={{ width: `${candidate.matchResult.experienceMatchScore}%` }} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{candidate.matchResult.experienceMatchScore}%</span>
                  </div>
                </div>

                <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 16 }}>
                  {candidate.matchResult.reasoning}
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                      Strengths
                    </div>
                    {(candidate.strengths.length > 0 ? candidate.strengths : candidate.matchResult.strengths).map((s, i) => (
                      <div key={i} style={{ display: "flex", gap: 6, alignItems: "flex-start", marginBottom: 6, fontSize: 14 }}>
                        <span style={{ color: "var(--brand-green)" }}>✓</span>
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                      Areas for Improvement
                    </div>
                    {(candidate.weaknesses.length > 0 ? candidate.weaknesses : candidate.matchResult.weaknesses).map((w, i) => (
                      <div key={i} style={{ display: "flex", gap: 6, alignItems: "flex-start", marginBottom: 6, fontSize: 14 }}>
                        <span style={{ color: "var(--brand-amber)" }}>!</span>
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Missing Skills */}
            {candidate.matchResult && candidate.matchResult.missingSkills.length > 0 && (
              <div className="card" style={{ padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>Missing Skills</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {candidate.matchResult.missingSkills.map((s, i) => (
                    <span key={i} className="badge badge-red">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* No evaluation yet */}
            {candidate.status !== "evaluated" && (
              <div className="card" style={{ padding: 40, textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>📋</div>
                <h3 style={{ fontWeight: 500, marginBottom: 8 }}>Interview Not Completed</h3>
                <p style={{ color: "var(--text-muted)", marginBottom: 20, fontSize: 14 }}>
                  {candidate.status === "interview-ready" || candidate.status === "matched"
                    ? "This candidate is ready for their AI interview."
                    : "Complete the resume upload and JD matching process first."}
                </p>
                {(candidate.status === "interview-ready" || candidate.status === "matched") && (
                  <button className="btn-primary" onClick={() => router.push(`/interview/${candidate.id}`)}>
                    Start Interview
                  </button>
                )}
                {candidate.status === "parsed" && (
                  <button className="btn-primary" onClick={() => router.push(`/upload?candidateId=${candidate.id}&step=match`)}>
                    Match with JD
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Interview Details Tab */}
        {activeTab === "interview" && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {candidate.answers.length === 0 ? (
              <div className="card" style={{ padding: 40, textAlign: "center" }}>
                <p style={{ color: "var(--text-muted)" }}>No interview answers recorded yet.</p>
              </div>
            ) : (
              candidate.answers.map((answer, i) => {
                const evaluation = candidate.evaluations.find(
                  (e) => e.questionId === answer.questionId
                );
                return (
                  <div key={i} className="card" style={{ padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4 }}>
                          Question {answer.questionId}
                        </div>
                        <h4 style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.4 }}>
                          {answer.question}
                        </h4>
                      </div>
                      {evaluation && (
                        <ScoreRing
                          score={evaluation.overallScore * 10}
                          size={52}
                          strokeWidth={4}
                        />
                      )}
                    </div>

                    <div
                      style={{
                        background: "var(--bg-primary)",
                        borderRadius: 8,
                        padding: 14,
                        fontSize: 14,
                        lineHeight: 1.6,
                        color: "var(--text-main)",
                        marginBottom: evaluation ? 12 : 0,
                      }}
                    >
                      <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
                        Candidate&apos;s Answer ({answer.duration}s)
                      </div>
                      {answer.transcript}
                    </div>

                    {evaluation && (
                      <div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, marginBottom: 8 }}>
                          {[
                            { label: "Technical", score: evaluation.technicalKnowledge },
                            { label: "Clarity", score: evaluation.clarity },
                            { label: "Problem Solving", score: evaluation.problemSolving },
                            { label: "Communication", score: evaluation.communication },
                            { label: "Relevance", score: evaluation.relevance },
                          ].map((criteria) => (
                            <div key={criteria.label} style={{ textAlign: "center" }}>
                              <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 4 }}>
                                {criteria.label}
                              </div>
                              <div
                                style={{
                                  fontSize: 16,
                                  fontWeight: 600,
                                  color:
                                    criteria.score >= 7
                                      ? "var(--brand-green)"
                                      : criteria.score >= 4
                                      ? "var(--brand-amber)"
                                      : "var(--brand-red)",
                                }}
                              >
                                {criteria.score}/10
                              </div>
                            </div>
                          ))}
                        </div>
                        <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5, fontStyle: "italic" }}>
                          {evaluation.reasoning}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Resume Data Tab */}
        {activeTab === "resume" && candidate.parsedResume && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Summary */}
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>Professional Summary</h3>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--text-muted)" }}>
                {candidate.parsedResume.summary}
              </p>
            </div>

            {/* Skills */}
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>Skills</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {candidate.parsedResume.skills.map((s, i) => (
                  <span key={i} className="badge badge-blue">{s}</span>
                ))}
              </div>
            </div>

            {/* Experience */}
            {candidate.parsedResume.experience.length > 0 && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>Experience</h3>
                {candidate.parsedResume.experience.map((exp, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "12px 0",
                      borderBottom: i < candidate.parsedResume.experience.length - 1 ? "1px solid var(--border-subtle)" : "none",
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: 15 }}>{exp.title}</div>
                    <div style={{ fontSize: 13, color: "var(--brand-primary)", marginBottom: 4 }}>
                      {exp.company} • {exp.duration}
                    </div>
                    <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
                      {exp.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Education */}
            {candidate.parsedResume.education.length > 0 && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>Education</h3>
                {candidate.parsedResume.education.map((edu, i) => (
                  <div key={i} style={{ marginBottom: 8 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{edu.degree}</div>
                    <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                      {edu.institution} • {edu.year}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Projects */}
            {candidate.parsedResume.projects.length > 0 && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>Projects</h3>
                {candidate.parsedResume.projects.map((proj, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "12px 0",
                      borderBottom: i < candidate.parsedResume.projects.length - 1 ? "1px solid var(--border-subtle)" : "none",
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 4 }}>{proj.name}</div>
                    <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5, marginBottom: 6 }}>
                      {proj.description}
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {proj.technologies.map((t, j) => (
                        <span key={j} className="badge badge-gray" style={{ fontSize: 11 }}>{t}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Certifications */}
            {candidate.parsedResume.certifications.length > 0 && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 12 }}>Certifications</h3>
                {candidate.parsedResume.certifications.map((cert, i) => (
                  <div key={i} style={{ display: "flex", gap: 6, marginBottom: 4, fontSize: 14 }}>
                    <span style={{ color: "var(--brand-green)" }}>✓</span>
                    {cert}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
