import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const CANDIDATES_FILE = path.join(DATA_DIR, "candidates.json");
const JOBS_FILE = path.join(DATA_DIR, "jobs.json");
const RESUMES_DIR = path.join(DATA_DIR, "resumes");
const RECORDINGS_DIR = path.join(DATA_DIR, "recordings");

function ensureDirs() {
  [DATA_DIR, RESUMES_DIR, RECORDINGS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
  if (!fs.existsSync(CANDIDATES_FILE))
    fs.writeFileSync(CANDIDATES_FILE, "[]");
  if (!fs.existsSync(JOBS_FILE)) fs.writeFileSync(JOBS_FILE, "[]");
}

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: {
    title: string;
    company: string;
    duration: string;
    description: string;
  }[];
  education: { degree: string; institution: string; year: string }[];
  projects: { name: string; description: string; technologies: string[] }[];
  certifications: string[];
  summary: string;
}

export interface MatchResult {
  skillMatchScore: number;
  experienceMatchScore: number;
  missingSkills: string[];
  overallFitScore: number;
  reasoning: string;
  strengths: string[];
  weaknesses: string[];
}

export interface InterviewQuestion {
  id: number;
  question: string;
  type: "technical" | "resume-specific" | "skill-gap" | "behavioral";
  difficulty: "easy" | "medium" | "hard";
}

export interface InterviewAnswer {
  questionId: number;
  question: string;
  transcript: string;
  timestamp: string;
  duration: number;
}

export interface AnswerEvaluation {
  questionId: number;
  technicalKnowledge: number;
  clarity: number;
  problemSolving: number;
  communication: number;
  relevance: number;
  overallScore: number;
  reasoning: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  resumeFile: string;
  parsedResume: ParsedResume | null;
  jobId: string | null;
  matchResult: MatchResult | null;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  evaluations: AnswerEvaluation[];
  finalScore: number | null;
  recommendation: "Reject" | "Consider" | "Shortlist" | null;
  strengths: string[];
  weaknesses: string[];
  status:
    | "uploaded"
    | "parsed"
    | "matched"
    | "interview-ready"
    | "interviewed"
    | "evaluated";
  createdAt: string;
  updatedAt: string;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  requirements: string[];
  createdAt: string;
}

// ---- Candidates ----
export function getCandidates(): Candidate[] {
  ensureDirs();
  const data = fs.readFileSync(CANDIDATES_FILE, "utf-8");
  return JSON.parse(data);
}

export function getCandidate(id: string): Candidate | undefined {
  return getCandidates().find((c) => c.id === id);
}

export function saveCandidate(candidate: Candidate): void {
  ensureDirs();
  const candidates = getCandidates();
  const idx = candidates.findIndex((c) => c.id === candidate.id);
  if (idx >= 0) {
    candidates[idx] = { ...candidate, updatedAt: new Date().toISOString() };
  } else {
    candidates.push(candidate);
  }
  fs.writeFileSync(CANDIDATES_FILE, JSON.stringify(candidates, null, 2));
}

export function deleteCandidate(id: string): void {
  ensureDirs();
  const candidates = getCandidates().filter((c) => c.id !== id);
  fs.writeFileSync(CANDIDATES_FILE, JSON.stringify(candidates, null, 2));
}

// ---- Jobs ----
export function getJobs(): Job[] {
  ensureDirs();
  const data = fs.readFileSync(JOBS_FILE, "utf-8");
  return JSON.parse(data);
}

export function getJob(id: string): Job | undefined {
  return getJobs().find((j) => j.id === id);
}

export function saveJob(job: Job): void {
  ensureDirs();
  const jobs = getJobs();
  const idx = jobs.findIndex((j) => j.id === job.id);
  if (idx >= 0) {
    jobs[idx] = job;
  } else {
    jobs.push(job);
  }
  fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2));
}

// ---- File paths ----
export function getResumePath(filename: string): string {
  ensureDirs();
  return path.join(RESUMES_DIR, filename);
}

export function getRecordingPath(filename: string): string {
  ensureDirs();
  return path.join(RECORDINGS_DIR, filename);
}
