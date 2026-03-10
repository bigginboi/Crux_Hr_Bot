"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";

interface Job {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    try {
      const res = await fetch("/api/jobs");
      const data = await res.json();
      setJobs(data.jobs || []);
    } catch {
      console.error("Failed to fetch jobs");
    } finally {
      setLoading(false);
    }
  }

  async function createJob() {
    if (!title.trim() || !description.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });
      if (res.ok) {
        setTitle("");
        setDescription("");
        setShowCreate(false);
        fetchJobs();
      }
    } catch {
      console.error("Failed to create job");
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}>
        <div className="fade-in-up" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.03em" }}>
              Job Descriptions
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 4 }}>
              Manage the job descriptions for candidate matching.
            </p>
          </div>
          <button className="btn-primary" onClick={() => setShowCreate(!showCreate)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New JD
          </button>
        </div>

        {/* Create Form */}
        {showCreate && (
          <div className="card zoom-in-95" style={{ padding: 24, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 16 }}>Create Job Description</h3>
            <input
              type="text"
              className="input"
              placeholder="Job Title (e.g. Senior React Developer)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ marginBottom: 12 }}
            />
            <textarea
              className="input"
              placeholder="Full job description including requirements, responsibilities, qualifications..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={8}
              style={{ resize: "vertical", minHeight: 150, lineHeight: 1.6, marginBottom: 16 }}
            />
            <div style={{ display: "flex", gap: 12 }}>
              <button
                className="btn-primary"
                onClick={createJob}
                disabled={creating || !title.trim() || !description.trim()}
                style={{ opacity: creating || !title.trim() || !description.trim() ? 0.6 : 1 }}
              >
                {creating ? "Creating..." : "Save Job Description"}
              </button>
              <button className="btn-secondary" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Jobs List */}
        {loading ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <div
              style={{ width: 24, height: 24, border: "2px solid var(--border-subtle)", borderTopColor: "var(--brand-primary)", borderRadius: "50%", margin: "0 auto" }}
              className="animate-spin"
            />
          </div>
        ) : jobs.length === 0 ? (
          <div className="card" style={{ padding: 40, textAlign: "center" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📄</div>
            <h3 style={{ fontWeight: 500, marginBottom: 8 }}>No Job Descriptions</h3>
            <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
              Create your first job description to start matching candidates.
            </p>
          </div>
        ) : (
          <div className="stagger-children" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {jobs
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((job) => (
                <div key={job.id} className="card card-interactive" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>{job.title}</h3>
                      <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
                        {job.description.substring(0, 200)}
                        {job.description.length > 200 ? "..." : ""}
                      </p>
                    </div>
                    <span style={{ fontSize: 12, color: "var(--text-light)", whiteSpace: "nowrap", marginLeft: 16 }}>
                      {new Date(job.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </main>
    </>
  );
}
