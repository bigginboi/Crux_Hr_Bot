"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";

interface Question {
  id: number;
  question: string;
  type: string;
  difficulty: string;
}

interface Answer {
  questionId: number;
  question: string;
  transcript: string;
  timestamp: string;
  duration: number;
}

interface CandidateData {
  id: string;
  name: string;
  questions: Question[];
  parsedResume: { summary: string };
  status: string;
}

type InterviewPhase = "preparing" | "asking" | "listening" | "processing" | "completed";

export default function InterviewPage() {
  const params = useParams();
  const router = useRouter();
  const candidateId = params.id as string;

  const [candidate, setCandidate] = useState<CandidateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<InterviewPhase>("preparing");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [interviewStarted, setInterviewStarted] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const answerStartTimeRef = useRef<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Load candidate
  useEffect(() => {
    fetch(`/api/candidates/${candidateId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.candidate) {
          setCandidate(data.candidate);
          if (!data.candidate.questions || data.candidate.questions.length === 0) {
            setError("No interview questions generated. Please go back and match with a JD first.");
          }
        } else {
          setError("Candidate not found");
        }
      })
      .catch(() => setError("Failed to load candidate"))
      .finally(() => setLoading(false));
  }, [candidateId]);

  // Recording timer
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Text-to-Speech
  const speakQuestion = useCallback((text: string): Promise<void> => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis) {
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.volume = 1;

      // Try to pick a good voice
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (v) =>
          v.name.includes("Google") ||
          v.name.includes("Samantha") ||
          v.name.includes("Microsoft") ||
          v.lang.startsWith("en")
      );
      if (preferredVoice) utterance.voice = preferredVoice;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        resolve();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }, []);

  // Speech-to-Text
  const startRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    let finalTranscript = "";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + " ";
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setCurrentTranscript(finalTranscript + interim);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      if (event.error !== "no-speech") {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      // Restart if still recording
      if (isRecording && recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {
          // Ignore if already started
        }
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isRecording]);

  // Start audio recording
  const startAudioRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000);
    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  };

  // Stop audio recording
  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
    }
  };

  // Start interview
  const startInterview = async () => {
    setInterviewStarted(true);
    setPhase("asking");
    await askQuestion(0);
  };

  // Ask a question
  const askQuestion = async (index: number) => {
    if (!candidate || index >= candidate.questions.length) {
      setPhase("completed");
      return;
    }

    setCurrentQuestionIndex(index);
    setPhase("asking");
    setCurrentTranscript("");

    const question = candidate.questions[index];
    const prefix = index === 0 ? `Hello ${candidate.name}. Let's start the interview. ` : "";
    await speakQuestion(prefix + question.question);

    // After speaking, switch to listening
    setPhase("listening");
    setIsRecording(true);
    answerStartTimeRef.current = Date.now();
    startRecognition();
    startAudioRecording();
  };

  // Submit current answer and move to next
  const submitAnswer = () => {
    if (!candidate) return;

    const question = candidate.questions[currentQuestionIndex];
    const duration = Math.round((Date.now() - answerStartTimeRef.current) / 1000);

    // Stop recording
    setIsRecording(false);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    stopAudioRecording();

    const answer: Answer = {
      questionId: question.id,
      question: question.question,
      transcript: currentTranscript.trim() || "(No response captured)",
      timestamp: new Date().toISOString(),
      duration,
    };

    const newAnswers = [...answers, answer];
    setAnswers(newAnswers);

    if (currentQuestionIndex < candidate.questions.length - 1) {
      // Next question
      setTimeout(() => askQuestion(currentQuestionIndex + 1), 1500);
    } else {
      // Interview complete
      setPhase("completed");
    }
  };

  // Skip question
  const skipQuestion = () => {
    if (!candidate) return;

    setIsRecording(false);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    stopAudioRecording();

    const question = candidate.questions[currentQuestionIndex];
    const answer: Answer = {
      questionId: question.id,
      question: question.question,
      transcript: "(Question skipped by candidate)",
      timestamp: new Date().toISOString(),
      duration: 0,
    };

    setAnswers([...answers, answer]);
    setCurrentTranscript("");

    if (currentQuestionIndex < candidate.questions.length - 1) {
      setTimeout(() => askQuestion(currentQuestionIndex + 1), 1000);
    } else {
      setPhase("completed");
    }
  };

  // Submit for evaluation
  const submitForEvaluation = async () => {
    setEvaluating(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId,
          answers,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      router.push(`/scorecard/${candidateId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Evaluation failed");
      setEvaluating(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
          <div style={{ textAlign: "center" }}>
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
            <p style={{ color: "var(--text-muted)" }}>Loading interview...</p>
          </div>
        </div>
      </>
    );
  }

  if (error && !candidate) {
    return (
      <>
        <Navbar />
        <div style={{ maxWidth: 600, margin: "60px auto", padding: "0 24px", textAlign: "center" }}>
          <div className="card" style={{ padding: 40 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
            <h2 style={{ marginBottom: 8 }}>Error</h2>
            <p style={{ color: "var(--text-muted)", marginBottom: 20 }}>{error}</p>
            <button className="btn-primary" onClick={() => router.push("/")}>
              Go to Dashboard
            </button>
          </div>
        </div>
      </>
    );
  }

  const totalQuestions = candidate?.questions?.length || 0;
  const progress = totalQuestions > 0 ? ((currentQuestionIndex + (phase === "completed" ? 1 : 0)) / totalQuestions) * 100 : 0;

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 800, margin: "0 auto", padding: "32px 24px" }}>
        {/* Error message */}
        {error && (
          <div
            style={{
              padding: "12px 16px",
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: 8,
              color: "#dc2626",
              fontSize: 14,
              marginBottom: 20,
            }}
          >
            {error}
          </div>
        )}

        {/* Header */}
        <div className="fade-in-up" style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h1 style={{ fontSize: 22, fontWeight: 600 }}>
              AI Interview{candidate ? ` — ${candidate.name}` : ""}
            </h1>
            {interviewStarted && (
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                Question {Math.min(currentQuestionIndex + 1, totalQuestions)} of {totalQuestions}
              </span>
            )}
          </div>

          {interviewStarted && (
            <div className="progress-bar" style={{ height: 3 }}>
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>

        {/* Pre-interview state */}
        {!interviewStarted && phase === "preparing" && (
          <div className="card fade-in-up" style={{ padding: 40, textAlign: "center" }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 20,
                background: "linear-gradient(135deg, var(--brand-primary), var(--brand-accent))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 24px",
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </div>

            <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>
              Ready for Your Interview?
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: 15, marginBottom: 8, maxWidth: 500, margin: "0 auto 24px" }}>
              The AI interviewer will ask you {totalQuestions} personalized questions.
              Make sure your microphone is enabled. Speak clearly and take your time.
            </p>

            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginBottom: 32 }}>
              <div className="badge badge-blue">🎤 Microphone Required</div>
              <div className="badge badge-amber">⏱ ~{totalQuestions * 2}-{totalQuestions * 3} min</div>
              <div className="badge badge-green">🤖 AI Powered</div>
            </div>

            <button
              className="btn-primary"
              onClick={startInterview}
              style={{ padding: "14px 32px", fontSize: 16 }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Begin Interview
            </button>
          </div>
        )}

        {/* Active Interview */}
        {interviewStarted && phase !== "completed" && candidate && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Current Question */}
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <span className={`badge ${
                  candidate.questions[currentQuestionIndex]?.type === "technical" ? "badge-blue" :
                  candidate.questions[currentQuestionIndex]?.type === "behavioral" ? "badge-amber" :
                  candidate.questions[currentQuestionIndex]?.type === "skill-gap" ? "badge-red" : "badge-gray"
                }`}>
                  {candidate.questions[currentQuestionIndex]?.type}
                </span>
                <span className="badge badge-gray">
                  {candidate.questions[currentQuestionIndex]?.difficulty}
                </span>
              </div>

              <h2 style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.5, marginBottom: 16 }}>
                {candidate.questions[currentQuestionIndex]?.question}
              </h2>

              {/* AI Speaking Indicator */}
              {phase === "asking" && isSpeaking && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 16px",
                    background: "var(--bg-primary)",
                    borderRadius: 8,
                  }}
                >
                  <div className="voice-wave">
                    <span /><span /><span /><span /><span /><span /><span />
                  </div>
                  <span style={{ fontSize: 14, color: "var(--brand-primary)", fontWeight: 500 }}>
                    AI is speaking...
                  </span>
                </div>
              )}

              {/* Listening / Recording */}
              {phase === "listening" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                      background: "#fef2f2",
                      borderRadius: 8,
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div
                        className="pulse-record"
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: "var(--brand-red)",
                        }}
                      />
                      <span style={{ fontSize: 14, fontWeight: 500, color: "var(--brand-red)" }}>
                        Recording...
                      </span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
                      {formatTime(recordingTime)}
                    </span>
                  </div>

                  {/* Live Transcript */}
                  <div
                    style={{
                      minHeight: 100,
                      padding: 16,
                      background: "var(--bg-primary)",
                      borderRadius: 8,
                      border: "1px solid var(--border-subtle)",
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                      Live Transcript
                    </div>
                    <p style={{ fontSize: 14, lineHeight: 1.6, color: currentTranscript ? "var(--text-main)" : "var(--text-light)" }}>
                      {currentTranscript || "Start speaking... your answer will appear here in real-time."}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 12 }}>
                    <button
                      className="btn-primary"
                      onClick={submitAnswer}
                      style={{ flex: 1, padding: "12px 20px" }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Submit Answer
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={skipQuestion}
                      style={{ padding: "12px 20px" }}
                    >
                      Skip
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Previous Answers Summary */}
            {answers.length > 0 && (
              <div className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                  Completed ({answers.length}/{totalQuestions})
                </div>
                {answers.map((a, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "8px 0",
                      borderBottom: i < answers.length - 1 ? "1px solid var(--border-subtle)" : "none",
                      display: "flex",
                      gap: 8,
                      alignItems: "flex-start",
                    }}
                  >
                    <span style={{ color: "var(--brand-green)", marginTop: 2 }}>✓</span>
                    <div style={{ fontSize: 13 }}>
                      <span style={{ fontWeight: 500 }}>Q{a.questionId}: </span>
                      <span style={{ color: "var(--text-muted)" }}>
                        {a.transcript.substring(0, 80)}
                        {a.transcript.length > 80 ? "..." : ""}
                      </span>
                      <span style={{ fontSize: 11, color: "var(--text-light)", marginLeft: 8 }}>
                        {a.duration}s
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Completed */}
        {phase === "completed" && (
          <div className="card fade-in-up" style={{ padding: 40, textAlign: "center" }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: "#dcfce7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
                fontSize: 28,
              }}
            >
              🎉
            </div>

            <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>
              Interview Complete!
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: 15, marginBottom: 8 }}>
              {answers.length} of {totalQuestions} questions answered.
            </p>
            <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 32, maxWidth: 400, margin: "0 auto 32px" }}>
              Click below to send all responses to the AI evaluation engine
              and generate a comprehensive candidate scorecard.
            </p>

            <button
              className="btn-primary"
              onClick={submitForEvaluation}
              disabled={evaluating}
              style={{
                padding: "14px 32px",
                fontSize: 16,
                opacity: evaluating ? 0.6 : 1,
              }}
            >
              {evaluating ? (
                <>
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      border: "2px solid rgba(255,255,255,0.3)",
                      borderTopColor: "white",
                      borderRadius: "50%",
                    }}
                    className="animate-spin"
                  />
                  Evaluating with AI...
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  Generate Scorecard
                </>
              )}
            </button>
          </div>
        )}
      </main>
    </>
  );
}
