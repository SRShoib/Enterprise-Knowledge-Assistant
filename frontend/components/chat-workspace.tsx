"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  Clock3,
  FileSearch,
  FileText,
  Lightbulb,
  Loader2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldCheck,
  Target,
  UploadCloud
} from "lucide-react";

import { askQuestion, getChatHistory } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type { ChatResponse, Citation, User } from "@/lib/types";

type HistoryItem = {
  id: number;
  question: string;
  answer: string;
  confidence_score: number;
  citations: Citation[];
  created_at: string;
};

const suggestedQuestions = [
  "What is the current leave policy for remote employees?",
  "Which documents define discount approval rules for Sales?",
  "What architecture standards are required for production APIs?"
];

function confidencePill(score: number) {
  if (score >= 0.75) return "status-pill pill-good";
  if (score >= 0.5) return "status-pill pill-warn";
  return "status-pill pill-low";
}

export function ChatWorkspace() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [question, setQuestion] = useState("");
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionName, setSessionName] = useState("New Chat");
  const [activeCitations, setActiveCitations] = useState<Citation[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState<ChatResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setUser(getStoredUser());
    setReady(true);
  }, []);

  useEffect(() => {
    async function loadHistory() {
      if (!user) {
        return;
      }
      try {
        const data = await getChatHistory();
        setHistory(data);
      } catch {
        setHistory([]);
      }
    }

    loadHistory();
  }, [user]);

  async function handleAsk() {
    if (!question.trim()) {
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await askQuestion({
        question,
        session_id: sessionId,
        top_k: 4
      });
      setSessionId(response.session_id);
      setSessionName(response.session_name);
      setCurrentAnswer(response);
      setActiveCitations(response.citations);
      setHistory((previous) => [
        {
          id: previous.length + 1,
          question,
          answer: response.answer,
          confidence_score: response.confidence_score,
          citations: response.citations,
          created_at: response.created_at
        },
        ...previous
      ]);
      setQuestion("");
    } catch (chatError: any) {
      setError(chatError?.response?.data?.detail || "Unable to get an answer right now.");
    } finally {
      setLoading(false);
    }
  }

  function resetWorkspace() {
    setQuestion("");
    setCurrentAnswer(null);
    setActiveCitations([]);
    setSessionId(null);
    setSessionName("New Chat");
  }

  if (!ready) {
    return (
      <div className="panel content-card">
        <div className="skeleton-stack">
          <div className="skeleton skeleton-line" style={{ width: "32%" }} />
          <div className="skeleton skeleton-line" style={{ width: "58%" }} />
          <div className="skeleton skeleton-line" style={{ width: "45%" }} />
          <div className="skeleton" style={{ height: 120 }} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="panel content-card">
        <div className="eyebrow">Authentication Required</div>
        <h2 className="u-mt-2">Sign in before searching internal knowledge.</h2>
        <p className="muted">
          This assistant only retrieves documents that are explicitly approved for your role.
        </p>
        <div className="u-mt-4" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/login" className="btn btn-primary">
            <Lock aria-hidden />
            Sign in to continue
          </Link>
          <Link href="/signup" className="btn btn-secondary">
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="hero">
        <div className="panel hero-card">
          <div className="eyebrow">Knowledge Workspace</div>
          <h2 className="u-mt-3" style={{ marginBottom: 10 }}>
            Ask anything. Get answers backed by evidence.
          </h2>
          <p className="muted" style={{ maxWidth: 560, margin: 0 }}>
            Grounded in documents approved for the <strong>{user.role}</strong> role — with
            citations on every response.
          </p>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Active role</div>
              <div className="stat-icon">
                <ShieldCheck aria-hidden />
              </div>
            </div>
            <h3>{user.role}</h3>
            <div className="muted">Filtered before generation.</div>
          </div>
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Session</div>
              <div className="stat-icon">
                <MessageSquare aria-hidden />
              </div>
            </div>
            <h3>{sessionName}</h3>
            <div className="muted">Named from your first question.</div>
          </div>
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Recent questions</div>
              <div className="stat-icon">
                <Clock3 aria-hidden />
              </div>
            </div>
            <h3>{history.length}</h3>
            <div className="muted">Saved for audit and review.</div>
          </div>
        </div>
      </section>

      <div className="workspace-grid">
        <aside className="panel sidebar-card">
          <div className="eyebrow">Try Asking</div>
          <div className="section-stack u-mt-4">
            {suggestedQuestions.map((item) => (
              <button
                key={item}
                type="button"
                className="history-item suggestion-item"
                onClick={() => setQuestion(item)}
              >
                <Lightbulb aria-hidden />
                <strong>{item}</strong>
              </button>
            ))}
          </div>

          <div className="u-mt-5">
            <div className="eyebrow">Quick Tips</div>
            <div className="section-stack u-mt-3">
              <div className="tip-row">
                <span className="tip-icon">
                  <Target aria-hidden />
                </span>
                One topic per question
              </div>
              <div className="tip-row">
                <span className="tip-icon">
                  <UploadCloud aria-hidden />
                </span>
                Upload missing sources
              </div>
              <div className="tip-row">
                <span className="tip-icon">
                  <BadgeCheck aria-hidden />
                </span>
                Verify citations before sharing
              </div>
            </div>
          </div>
        </aside>

        <section className="section-stack">
          <div className="panel chat-input-card">
            <div className="eyebrow">Ask A Question</div>
            <div className="u-mt-3" style={{ display: "grid", gap: 12 }}>
              <textarea
                className="textarea"
                placeholder="e.g. What is our remote work policy?"
                rows={4}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
              {error ? (
                <div className="form-alert alert-error" role="alert">
                  <AlertCircle aria-hidden />
                  <span>{error}</span>
                </div>
              ) : null}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="btn btn-primary" type="button" disabled={loading} onClick={handleAsk}>
                  {loading ? <Loader2 className="spin" aria-hidden /> : <Send aria-hidden />}
                  {loading ? "Retrieving evidence..." : "Generate grounded answer"}
                </button>
                <button className="btn btn-secondary" type="button" onClick={resetWorkspace}>
                  <RotateCcw aria-hidden />
                  Start fresh
                </button>
              </div>
            </div>
          </div>

          <div className="panel content-card">
            <div className="document-header">
              <div>
                <div className="eyebrow">Assistant Response</div>
                <h3 className="u-mt-2">Answer and evidence trail</h3>
              </div>
              {currentAnswer ? (
                <div className={confidencePill(currentAnswer.confidence_score)}>
                  Confidence <strong>{currentAnswer.confidence_score.toFixed(3)}</strong>
                </div>
              ) : null}
            </div>

            <div className="assistant-answer u-mt-4">
              {loading ? (
                <div className="typing-dots" aria-label="Generating answer">
                  <span />
                  <span />
                  <span />
                </div>
              ) : currentAnswer ? (
                <p className="answer-text">{currentAnswer.answer}</p>
              ) : (
                <p className="muted" style={{ margin: 0 }}>
                  Your answer will appear here.
                </p>
              )}
            </div>

            <div className="u-mt-6">
              <div className="document-header">
                <div>
                  <div className="eyebrow">Citation Review</div>
                  <h3 className="u-mt-2">Sources behind the answer</h3>
                </div>
              </div>

              <div className="section-stack u-mt-3">
                {activeCitations.length ? (
                  activeCitations.map((citation) => (
                    <div key={citation.chunk_id} className="citation-item">
                      <div className="document-header">
                        <div className="citation-title">
                          <FileText aria-hidden />
                          <strong>{citation.title}</strong>
                        </div>
                        <div className={confidencePill(citation.score)}>
                          Score <strong>{citation.score.toFixed(3)}</strong>
                        </div>
                      </div>
                      <div className="muted" style={{ margin: "8px 0 10px" }}>
                        Chunk {citation.chunk_id}
                      </div>
                      <div style={{ lineHeight: 1.65 }}>{citation.content_preview}</div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    <FileSearch aria-hidden />
                    No citations yet. Ask a question to inspect the evidence trail.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="panel content-card">
            <div className="eyebrow">Recent Activity</div>
            <h3 className="u-mt-2">Recent questions</h3>
            <div className="section-stack u-mt-4">
              {history.slice(0, 6).length ? (
                history.slice(0, 6).map((item) => (
                  <button
                    key={`${item.created_at}-${item.question}`}
                    type="button"
                    className="history-item"
                    onClick={() => setActiveCitations(item.citations)}
                  >
                    <div className="document-header">
                      <strong>{item.question}</strong>
                      <div className={confidencePill(item.confidence_score)}>
                        Score <strong>{item.confidence_score.toFixed(3)}</strong>
                      </div>
                    </div>
                    <div className="muted" style={{ marginTop: 8, lineHeight: 1.6 }}>
                      {item.answer.slice(0, 180)}...
                    </div>
                  </button>
                ))
              ) : (
                <div className="empty-state">
                  <Clock3 aria-hidden />
                  No questions asked yet. Start with a policy or workflow question.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
