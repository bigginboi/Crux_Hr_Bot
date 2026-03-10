"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ScoreRing from "@/components/ScoreRing";

interface Candidate {
  id: string;
  name: string;
  email: string;
  status: string;
  matchResult: {
    overallFitScore: number;
    skillMatchScore: number;
    experienceMatchScore: number;
    missingSkills: string[];
    strengths: string[];
  } | null;
  finalScore: number | null;
  recommendation: string | null;
  parsedResume: {
    skills: string[];
    summary: string;
  } | null;
  createdAt: string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  uploaded: { label: "Uploaded", className: "badge-gray" },
  parsed: { label: "Parsed", className: "badge-blue" },
  matched: { label: "Matched", className: "badge-amber" },
  "interview-ready": { label: "Ready", className: "badge-blue" },
  interviewed: { label: "Interviewed", className: "badge-amber" },
  evaluated: { label: "Evaluated", className: "badge-green" },
};

const recommendationConfig: Record<string, { className: string }> = {
  Shortlist: { className: "badge-green" },
  Consider: { className: "badge-amber" },
  Reject: { className: "badge-red" },
};

export default function Dashboard() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCandidates();
  }, []);

  async function fetchCandidates() {
    try {
      const res = await fetch("/api/candidates");
      const data = await res.json();
      setCandidates(data.candidates || []);
    } catch (err) {
      console.error("Failed to fetch candidates:", err);
    } finally {
      setLoading(false);
    }
  }

  const evaluated = candidates.filter((c) => c.status === "evaluated");
  const inProgress = candidates.filter((c) => c.status !== "evaluated");
  const avgScore =
    evaluated.length > 0
      ? Math.round(
          evaluated.reduce((sum, c) => sum + (c.finalScore || 0), 0) /
            evaluated.length
        )
      : 0;

  return (
    <>
      <Navbar />
      <main
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "32px 24px",
        }}
      >
        {/* Hero Stats */}
        <div className="fade-in-up" style={{ marginBottom: 40 }}>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              marginBottom: 4,
            }}
          >
            Recruiter Dashboard
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: 15 }}>
            Manage candidates, view match scores, and access AI evaluations.
          </p>
        </div>

        {/* Stat Cards */}
        <div
          className="stagger-children"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 16,
            marginBottom: 32,
          }}
        >
          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 8,
              }}
            >
              Total Candidates
            </div>
            <div
              style={{
                fontSize: 32,
                fontWeight: 600,
                letterSpacing: "-0.03em",
              }}
            >
              {candidates.length}
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 8,
              }}
            >
              Evaluated
            </div>
            <div
              style={{
                fontSize: 32,
                fontWeight: 600,
                letterSpacing: "-0.03em",
                color: "var(--brand-green)",
              }}
            >
              {evaluated.length}
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 8,
              }}
            >
              In Progress
            </div>
            <div
              style={{
                fontSize: 32,
                fontWeight: 600,
                letterSpacing: "-0.03em",
                color: "var(--brand-amber)",
              }}
            >
              {inProgress.length}
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: 8,
              }}
            >
              Avg Score
            </div>
            <div
              style={{
                fontSize: 32,
                fontWeight: 600,
                letterSpacing: "-0.03em",
              }}
            >
              {avgScore || "—"}
            </div>
          </div>
        </div>

        {/* Candidates Table */}
        <div className="card fade-in-up" style={{ overflow: "hidden" }}>
          <div
            style={{
              padding: "16px 20px",
              borderBottom: "1px solid var(--border-subtle)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 500 }}>
              All Candidates
            </h2>
            <Link
              href="/upload"
              className="btn-primary"
              style={{ fontSize: 13, padding: "6px 14px" }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add Candidate
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center" }}>
              <div
                style={{
                  width: 24,
                  height: 24,
                  border: "2px solid var(--border-subtle)",
                  borderTopColor: "var(--brand-primary)",
                  borderRadius: "50%",
                  margin: "0 auto 12px",
                }}
                className="animate-spin"
              />
              <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
                Loading candidates...
              </p>
            </div>
          ) : candidates.length === 0 ? (
            <div style={{ padding: "60px 40px", textAlign: "center" }}>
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
                  stroke="var(--text-muted)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 500,
                  marginBottom: 4,
                }}
              >
                No candidates yet
              </h3>
              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: 14,
                  marginBottom: 20,
                }}
              >
                Upload a resume to get started with AI-powered screening.
              </p>
              <Link
                href="/upload"
                className="btn-primary"
              >
                Upload First Resume
              </Link>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 14,
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: "1px solid var(--border-subtle)",
                      background: "var(--bg-primary)",
                    }}
                  >
                    <th
                      style={{
                        padding: "10px 20px",
                        textAlign: "left",
                        fontWeight: 500,
                        color: "var(--text-muted)",
                        fontSize: 12,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Candidate
                    </th>
                    <th
                      style={{
                        padding: "10px 16px",
                        textAlign: "left",
                        fontWeight: 500,
                        color: "var(--text-muted)",
                        fontSize: 12,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Status
                    </th>
                    <th
                      style={{
                        padding: "10px 16px",
                        textAlign: "center",
                        fontWeight: 500,
                        color: "var(--text-muted)",
                        fontSize: 12,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Match
                    </th>
                    <th
                      style={{
                        padding: "10px 16px",
                        textAlign: "center",
                        fontWeight: 500,
                        color: "var(--text-muted)",
                        fontSize: 12,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Final Score
                    </th>
                    <th
                      style={{
                        padding: "10px 16px",
                        textAlign: "center",
                        fontWeight: 500,
                        color: "var(--text-muted)",
                        fontSize: 12,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Verdict
                    </th>
                    <th
                      style={{
                        padding: "10px 20px",
                        textAlign: "right",
                        fontWeight: 500,
                        color: "var(--text-muted)",
                        fontSize: 12,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {candidates
                    .sort(
                      (a, b) =>
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime()
                    )
                    .map((candidate) => {
                      const sc = statusConfig[candidate.status] || {
                        label: candidate.status,
                        className: "badge-gray",
                      };
                      return (
                        <tr
                          key={candidate.id}
                          style={{
                            borderBottom: "1px solid var(--border-subtle)",
                            transition: "background 150ms",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.background =
                              "var(--bg-primary)")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.background = "transparent")
                          }
                        >
                          <td style={{ padding: "14px 20px" }}>
                            <div>
                              <div style={{ fontWeight: 500 }}>
                                {candidate.name}
                              </div>
                              <div
                                style={{
                                  fontSize: 12,
                                  color: "var(--text-muted)",
                                  marginTop: 2,
                                }}
                              >
                                {candidate.email}
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 16px" }}>
                            <span className={`badge ${sc.className}`}>
                              {sc.label}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "14px 16px",
                              textAlign: "center",
                            }}
                          >
                            {candidate.matchResult ? (
                              <ScoreRing
                                score={candidate.matchResult.overallFitScore}
                                size={44}
                                strokeWidth={4}
                              />
                            ) : (
                              <span
                                style={{
                                  color: "var(--text-light)",
                                  fontSize: 13,
                                }}
                              >
                                —
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              padding: "14px 16px",
                              textAlign: "center",
                            }}
                          >
                            {candidate.finalScore !== null ? (
                              <span
                                style={{
                                  fontWeight: 600,
                                  fontSize: 16,
                                  color:
                                    candidate.finalScore >= 70
                                      ? "var(--brand-green)"
                                      : candidate.finalScore >= 40
                                      ? "var(--brand-amber)"
                                      : "var(--brand-red)",
                                }}
                              >
                                {candidate.finalScore}
                              </span>
                            ) : (
                              <span
                                style={{
                                  color: "var(--text-light)",
                                  fontSize: 13,
                                }}
                              >
                                —
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              padding: "14px 16px",
                              textAlign: "center",
                            }}
                          >
                            {candidate.recommendation ? (
                              <span
                                className={`badge ${
                                  recommendationConfig[
                                    candidate.recommendation
                                  ]?.className || "badge-gray"
                                }`}
                              >
                                {candidate.recommendation}
                              </span>
                            ) : (
                              <span
                                style={{
                                  color: "var(--text-light)",
                                  fontSize: 13,
                                }}
                              >
                                —
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              padding: "14px 20px",
                              textAlign: "right",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                gap: 8,
                                justifyContent: "flex-end",
                              }}
                            >
                              {candidate.status === "parsed" && (
                                <Link
                                  href={`/upload?candidateId=${candidate.id}&step=match`}
                                  className="btn-secondary"
                                  style={{
                                    fontSize: 12,
                                    padding: "5px 12px",
                                  }}
                                >
                                  Match JD
                                </Link>
                              )}
                              {(candidate.status === "matched" ||
                                candidate.status === "interview-ready") && (
                                <Link
                                  href={`/interview/${candidate.id}`}
                                  className="btn-primary"
                                  style={{
                                    fontSize: 12,
                                    padding: "5px 12px",
                                  }}
                                >
                                  Interview
                                </Link>
                              )}
                              {candidate.status === "evaluated" && (
                                <Link
                                  href={`/scorecard/${candidate.id}`}
                                  className="btn-success"
                                  style={{
                                    fontSize: 12,
                                    padding: "5px 12px",
                                  }}
                                >
                                  Scorecard
                                </Link>
                              )}
                              <Link
                                href={`/scorecard/${candidate.id}`}
                                className="btn-secondary"
                                style={{
                                  fontSize: 12,
                                  padding: "5px 12px",
                                }}
                              >
                                View
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
