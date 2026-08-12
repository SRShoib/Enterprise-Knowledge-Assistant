"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  FileText,
  Inbox,
  Repeat,
  TrendingDown,
  Users
} from "lucide-react";

import { getDashboardStats, listDocuments } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type { DashboardStats, DocumentItem, User } from "@/lib/types";

function statusLabel(status: DocumentItem["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function statusPill(status: DocumentItem["status"]) {
  if (status === "processed") return "status-pill pill-good";
  if (status === "failed") return "status-pill pill-low";
  return "status-pill pill-warn";
}

export function AdminDashboard() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setUser(getStoredUser());
    setReady(true);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [dashboardData, documentData] = await Promise.all([
          getDashboardStats(),
          listDocuments()
        ]);
        setStats(dashboardData);
        setDocuments(documentData);
      } catch (loadError: any) {
        setError(loadError?.response?.data?.detail || "Unable to load dashboard data.");
      }
    }

    if (user?.role === "Admin") {
      load();
    }
  }, [user]);

  if (!ready) {
    return (
      <div className="panel content-card">
        <div className="skeleton-stack">
          <div className="skeleton skeleton-line" style={{ width: "28%" }} />
          <div className="skeleton skeleton-line" style={{ width: "52%" }} />
          <div className="skeleton" style={{ height: 110 }} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <div className="panel content-card">Login required.</div>;
  }

  if (user.role !== "Admin") {
    return (
      <div className="panel content-card">
        <h2>Admin access only</h2>
        <p className="muted">This view is reserved for administrators.</p>
      </div>
    );
  }

  const processedDocuments = documents.filter((document) => document.status === "processed").length;
  const failedDocuments = documents.filter((document) => document.status === "failed").length;

  return (
    <>
      <section className="hero">
        <div className="panel hero-card">
          <div className="eyebrow">Knowledge Oversight</div>
          <h2 className="u-mt-3" style={{ marginBottom: 10 }}>
            Coverage, weak spots, and knowledge health at a glance.
          </h2>
          <p className="muted" style={{ maxWidth: 560, margin: 0 }}>
            Intake signals and question quality, side by side.
          </p>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Documents</div>
              <div className="stat-icon">
                <FileText aria-hidden />
              </div>
            </div>
            <h3>{stats?.total_documents ?? 0}</h3>
            <div className="muted">In the library.</div>
          </div>
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Users</div>
              <div className="stat-icon">
                <Users aria-hidden />
              </div>
            </div>
            <h3>{stats?.total_users ?? 0}</h3>
            <div className="muted">Active accounts.</div>
          </div>
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Processed</div>
              <div className="stat-icon">
                <CheckCircle2 aria-hidden />
              </div>
            </div>
            <h3>{processedDocuments}</h3>
            <div className="muted">Available for search.</div>
          </div>
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Failed</div>
              <div className="stat-icon">
                <AlertTriangle aria-hidden />
              </div>
            </div>
            <h3>{failedDocuments}</h3>
            <div className="muted">Need review.</div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="form-alert alert-error" style={{ marginBottom: 16 }} role="alert">
          <AlertTriangle aria-hidden />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid layout-admin-main">
        <section className="panel content-card">
          <div className="eyebrow">Question Signals</div>
          <h3 className="u-mt-2">What users keep asking</h3>

          <div className="grid layout-admin-two u-mt-4">
            <div className="section-stack">
              {(stats?.most_asked_questions ?? []).length ? (
                (stats?.most_asked_questions ?? []).map((item) => (
                  <div key={item.question} className="library-item">
                    <strong>{item.question}</strong>
                    <div className="muted" style={{ marginTop: 8 }}>
                      Asked {item.count} times
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <BarChart3 aria-hidden />
                  No repeated questions yet.
                </div>
              )}
            </div>

            <div className="section-stack">
              {(stats?.low_confidence_queries ?? []).length ? (
                (stats?.low_confidence_queries ?? []).map((item) => (
                  <div key={item.id} className="library-item">
                    <strong>{item.question}</strong>
                    <div className="status-pill pill-low" style={{ marginTop: 10 }}>
                      Score <strong>{item.confidence_score.toFixed(3)}</strong>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <CheckCircle2 aria-hidden />
                  No low-confidence queries yet.
                </div>
              )}
            </div>
          </div>
        </section>

        <aside className="panel sidebar-card">
          <div className="eyebrow">Signals</div>
          <div className="section-stack u-mt-3">
            <div className="tip-row">
              <span className="tip-icon">
                <TrendingDown aria-hidden />
              </span>
              Low confidence = missing coverage
            </div>
            <div className="tip-row">
              <span className="tip-icon">
                <Repeat aria-hidden />
              </span>
              Repeats deserve an FAQ doc
            </div>
            <div className="tip-row">
              <span className="tip-icon">
                <AlertTriangle aria-hidden />
              </span>
              Review failed ingestions
            </div>
          </div>
        </aside>
      </div>

      <section className="panel content-card u-mt-5">
        <div className="document-header">
          <div>
            <div className="eyebrow">Document Library</div>
            <h3 className="u-mt-2">Everything in the library</h3>
          </div>
        </div>

        <div className="section-stack u-mt-4">
          {documents.length ? (
            documents.map((document) => (
              <article key={document.id} className="library-item">
                <div className="document-header">
                  <div>
                    <strong>{document.title}</strong>
                    <div className="muted" style={{ marginTop: 6 }}>
                      {document.department} · {document.document_kind} · {document.original_filename}
                    </div>
                  </div>
                  <div className={statusPill(document.status)}>
                    Status <strong>{statusLabel(document.status)}</strong>
                  </div>
                </div>

                <div style={{ marginTop: 12, lineHeight: 1.7 }}>
                  {document.summary || "No summary provided."}
                </div>

                <div className="chip-row" style={{ marginTop: 14 }}>
                  {document.allowed_roles.map((role) => (
                    <span key={`${document.id}-${role}`} className="role-chip">
                      {role}
                    </span>
                  ))}
                  {document.tags.map((tag) => (
                    <span key={`${document.id}-${tag}`} className="tag-chip">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="muted" style={{ marginTop: 12 }}>
                  Chunks: {document.chunk_count}
                  {document.source_label ? ` · Source: ${document.source_label}` : ""}
                  {document.last_ingested_at
                    ? ` · Last ingested: ${new Date(document.last_ingested_at).toLocaleString()}`
                    : ""}
                </div>
              </article>
            ))
          ) : (
            <div className="empty-state">
              <Inbox aria-hidden />
              No documents uploaded yet. The library fills up as teams add sources.
            </div>
          )}
        </div>
      </section>
    </>
  );
}
