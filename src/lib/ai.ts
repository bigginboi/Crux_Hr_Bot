import type {
  ParsedResume,
  MatchResult,
  InterviewQuestion,
  AnswerEvaluation,
} from "./db";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

async function callGemini(prompt: string): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is not set. Please add it to your .env.local file."
    );
  }

  const res = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error: ${res.status} - ${err}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

function extractJSON(text: string): string {
  // Try to extract JSON from markdown code blocks
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();

  // Try to find raw JSON
  const jsonMatch = text.match(/[\[{][\s\S]*[\]}]/);
  if (jsonMatch) return jsonMatch[0].trim();

  return text.trim();
}

// ---- Resume Parsing ----
export async function parseResume(text: string): Promise<ParsedResume> {
  const prompt = `You are an expert HR resume parser. Analyze the following resume text and extract structured data.

RESUME TEXT:
${text}

Return ONLY valid JSON with this exact structure (no markdown, no explanation):
{
  "name": "Full Name",
  "email": "email@example.com",
  "phone": "phone number or empty string",
  "skills": ["skill1", "skill2"],
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "duration": "e.g. Jan 2020 - Dec 2022",
      "description": "Brief description of role and responsibilities"
    }
  ],
  "education": [
    {
      "degree": "Degree Name",
      "institution": "University Name",
      "year": "Graduation Year"
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "description": "Brief description",
      "technologies": ["tech1", "tech2"]
    }
  ],
  "certifications": ["cert1", "cert2"],
  "summary": "A concise 2-3 sentence professional summary of the candidate"
}

If a field is not found in the resume, use empty string or empty array. Be thorough and accurate.`;

  const response = await callGemini(prompt);
  const json = extractJSON(response);
  return JSON.parse(json) as ParsedResume;
}

// ---- JD vs CV Matching ----
export async function matchJdCv(
  jd: string,
  resume: ParsedResume
): Promise<MatchResult> {
  const prompt = `You are an expert HR recruiter AI. Compare the following Job Description with the candidate's resume data and provide a detailed match analysis.

JOB DESCRIPTION:
${jd}

CANDIDATE RESUME DATA:
${JSON.stringify(resume, null, 2)}

Analyze skill overlap, experience relevance, education match, and overall fit.

Return ONLY valid JSON with this exact structure:
{
  "skillMatchScore": 75,
  "experienceMatchScore": 80,
  "missingSkills": ["skill1", "skill2"],
  "overallFitScore": 72,
  "reasoning": "Detailed 3-4 sentence explanation of why this candidate is/isn't a good fit",
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2"]
}

Scores are 0-100. Be fair, realistic, and specific in your evaluation.`;

  const response = await callGemini(prompt);
  const json = extractJSON(response);
  return JSON.parse(json) as MatchResult;
}

// ---- Question Generation ----
export async function generateQuestions(
  jd: string,
  resume: ParsedResume,
  matchResult: MatchResult
): Promise<InterviewQuestion[]> {
  const prompt = `You are an expert technical interviewer. Generate personalized interview questions based on the job description, candidate resume, and match analysis.

JOB DESCRIPTION:
${jd}

CANDIDATE RESUME:
${JSON.stringify(resume, null, 2)}

MATCH ANALYSIS:
${JSON.stringify(matchResult, null, 2)}

Generate exactly 10 interview questions with a good mix of types. Focus on:
- Technical questions related to the role (3-4 questions)
- Resume-specific questions about their projects/experience (2-3 questions)
- Skill gap questions for missing skills (1-2 questions)
- Behavioral questions (2 questions)

Return ONLY valid JSON array:
[
  {
    "id": 1,
    "question": "Full question text",
    "type": "technical",
    "difficulty": "medium"
  }
]

Types: "technical", "resume-specific", "skill-gap", "behavioral"
Difficulty: "easy", "medium", "hard"

Make questions conversational and specific to this candidate. Start with easier questions and gradually increase difficulty.`;

  const response = await callGemini(prompt);
  const json = extractJSON(response);
  return JSON.parse(json) as InterviewQuestion[];
}

// ---- Answer Evaluation ----
export async function evaluateAnswer(
  question: string,
  answer: string,
  jd: string,
  resumeContext: string
): Promise<AnswerEvaluation> {
  const prompt = `You are an expert interview evaluator. Evaluate the candidate's answer to the following interview question.

QUESTION: ${question}

CANDIDATE'S ANSWER: ${answer}

JOB CONTEXT: ${jd}

RESUME CONTEXT: ${resumeContext}

Evaluate the answer on these criteria (each scored 1-10):
1. Technical Knowledge - How well does the answer demonstrate relevant technical understanding?
2. Clarity - How clearly and articulately is the answer communicated?
3. Problem Solving - Does the answer show analytical and problem-solving skills?
4. Communication - How well structured and professional is the response?
5. Relevance - How relevant is the answer to the question asked?

Return ONLY valid JSON:
{
  "technicalKnowledge": 7,
  "clarity": 8,
  "problemSolving": 6,
  "communication": 7,
  "relevance": 8,
  "overallScore": 7,
  "reasoning": "2-3 sentence explanation of the evaluation"
}

Be fair but honest. If the answer is vague, incomplete, or irrelevant, score accordingly.`;

  const response = await callGemini(prompt);
  const json = extractJSON(response);
  const evaluation = JSON.parse(json);
  return evaluation as AnswerEvaluation;
}

// ---- Final Scorecard Generation ----
export async function generateFinalScore(
  matchResult: MatchResult,
  evaluations: AnswerEvaluation[]
): Promise<{
  finalScore: number;
  recommendation: "Reject" | "Consider" | "Shortlist";
  strengths: string[];
  weaknesses: string[];
}> {
  const avgInterviewScore =
    evaluations.length > 0
      ? evaluations.reduce((sum, e) => sum + e.overallScore, 0) /
        evaluations.length
      : 0;

  const prompt = `You are a senior HR director making a final hiring recommendation.

JD-CV MATCH ANALYSIS:
- Skill Match: ${matchResult.skillMatchScore}/100
- Experience Match: ${matchResult.experienceMatchScore}/100
- Overall Fit: ${matchResult.overallFitScore}/100
- Strengths: ${matchResult.strengths.join(", ")}
- Weaknesses: ${matchResult.weaknesses.join(", ")}

INTERVIEW PERFORMANCE:
- Average Score: ${(avgInterviewScore * 10).toFixed(1)}/100
- Individual Evaluations: ${JSON.stringify(evaluations.map((e) => ({ score: e.overallScore, reasoning: e.reasoning })))}

Generate a final assessment. Return ONLY valid JSON:
{
  "finalScore": 73,
  "recommendation": "Consider",
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2"]
}

finalScore: 0-100 (weighted: 40% match score + 60% interview performance)
recommendation: "Reject" (0-39), "Consider" (40-69), "Shortlist" (70-100)
List 3-5 specific strengths and 2-3 specific weaknesses.`;

  const response = await callGemini(prompt);
  const json = extractJSON(response);
  return JSON.parse(json);
}
