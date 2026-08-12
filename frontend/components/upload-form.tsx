"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlignLeft,
  CheckCircle2,
  EyeOff,
  FileText,
  Layers,
  Loader2,
  ShieldCheck,
  Type,
  UploadCloud
} from "lucide-react";

import { uploadDocument } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";
import type { User } from "@/lib/types";

const roles = ["Admin", "HR", "Engineer", "Sales"];
const documentKinds = [
  { value: "policy", label: "Policy" },
  { value: "procedure", label: "Procedure" },
  { value: "handbook", label: "Handbook" },
  { value: "playbook", label: "Playbook" },
  { value: "reference", label: "Reference" },
  { value: "other", label: "Other" }
];

export function UploadForm() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setUser(getStoredUser());
    setReady(true);
  }, []);

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setLoading(true);
    setMessage("");
    setError("");
    const formData = new FormData(form);

    const selectedRoles = formData.getAll("allowed_roles").map((item) => String(item));
    if (!selectedRoles.length) {
      setLoading(false);
      setError("Select at least one allowed role.");
      return;
    }

    const file = formData.get("file");
    if (!(file instanceof File) || !file.size) {
      setLoading(false);
      setError("Choose a document file before uploading.");
      return;
    }

    const tags = String(formData.get("tags") || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = new FormData();
    payload.append("file", file);
    payload.append("title", String(formData.get("title") || ""));
    payload.append("department", String(formData.get("department") || ""));
    payload.append("document_kind", String(formData.get("document_kind") || "other"));
    payload.append("source_label", String(formData.get("source_label") || ""));
    payload.append("allowed_roles", JSON.stringify(selectedRoles));
    payload.append("tags", JSON.stringify(tags));
    payload.append("summary", String(formData.get("summary") || ""));

    try {
      const document = await uploadDocument(payload);
      setMessage(
        `Indexed "${document.title}" as a ${document.document_kind} document with ${document.chunk_count} chunks.`
      );
      form.reset();
    } catch (uploadError: any) {
      setError(uploadError?.response?.data?.detail || "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) {
    return (
      <div className="panel upload-form-card">
        <div className="skeleton-stack">
          <div className="skeleton skeleton-line" style={{ width: "30%" }} />
          <div className="skeleton skeleton-line" style={{ width: "55%" }} />
          <div className="skeleton" style={{ height: 100 }} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="panel upload-form-card">
        <h2>Please login before uploading documents.</h2>
      </div>
    );
  }

  return (
    <>
      <section className="hero">
        <div className="panel hero-card">
          <div className="eyebrow">Knowledge Intake</div>
          <h2 className="u-mt-3" style={{ marginBottom: 10 }}>
            Turn documents into searchable knowledge.
          </h2>
          <p className="muted" style={{ maxWidth: 560, margin: 0 }}>
            Files are parsed, embedded, and indexed — visible only to the roles you choose.
          </p>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Supported files</div>
              <div className="stat-icon">
                <FileText aria-hidden />
              </div>
            </div>
            <h3>PDF, DOCX, TXT</h3>
            <div className="muted">Indexed automatically.</div>
          </div>
          <div className="stat-card">
            <div className="stat-head">
              <div className="eyebrow">Uploader role</div>
              <div className="stat-icon">
                <ShieldCheck aria-hidden />
              </div>
            </div>
            <h3>{user.role}</h3>
            <div className="muted">Uploads scoped to your role.</div>
          </div>
        </div>
      </section>

      <div className="upload-layout">
        <section className="panel upload-form-card">
          <div className="eyebrow">Upload Document</div>
          <h3 className="u-mt-2">Describe the source</h3>

          <form onSubmit={handleUpload} className="grid u-mt-5">
            <label className="field">
              <span className="field-label">Title</span>
              <input className="input" name="title" placeholder="FY26 Remote Work Policy" required />
            </label>

            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <label className="field">
                <span className="field-label">Department</span>
                <input className="input" name="department" placeholder="HR" required />
              </label>
              <label className="field">
                <span className="field-label">Document kind</span>
                <select className="select" name="document_kind" defaultValue="policy">
                  {documentKinds.map((kind) => (
                    <option key={kind.value} value={kind.value}>
                      {kind.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span className="field-label">Source label</span>
              <input className="input" name="source_label" placeholder="e.g. HR Shared Drive" />
            </label>

            <label className="field">
              <span className="field-label">Tags (comma separated)</span>
              <input className="input" name="tags" placeholder="leave, remote-work, handbook, benefits" />
            </label>

            <label className="field">
              <span className="field-label">Summary</span>
              <textarea
                className="textarea"
                name="summary"
                placeholder="Short operational summary for admins and future reviewers"
                rows={4}
              />
            </label>

            <div className="field">
              <span className="field-label">Allowed roles</span>
              <div className="document-meta">
                {roles.map((role) => (
                  <label key={role} className="role-chip">
                    <input
                      name="allowed_roles"
                      type="checkbox"
                      value={role}
                      defaultChecked={role === user.role}
                    />
                    {role}
                  </label>
                ))}
              </div>
            </div>

            <label className="field">
              <span className="field-label">Document file</span>
              <input className="input" name="file" type="file" required />
            </label>

            {message ? (
              <div className="form-alert alert-success" role="status">
                <CheckCircle2 aria-hidden />
                <span>{message}</span>
              </div>
            ) : null}
            {error ? (
              <div className="form-alert alert-error" role="alert">
                <AlertCircle aria-hidden />
                <span>{error}</span>
              </div>
            ) : null}

            <button className="btn btn-primary" disabled={loading} type="submit">
              {loading ? <Loader2 className="spin" aria-hidden /> : <UploadCloud aria-hidden />}
              {loading ? "Processing document..." : "Upload and index document"}
            </button>
          </form>
        </section>

        <aside className="panel guide-card">
          <div className="eyebrow">Good Intake</div>
          <div className="section-stack u-mt-4">
            <div className="tip-row">
              <span className="tip-icon">
                <Type aria-hidden />
              </span>
              Clear, versioned titles
            </div>
            <div className="tip-row">
              <span className="tip-icon">
                <Layers aria-hidden />
              </span>
              One primary document kind
            </div>
            <div className="tip-row">
              <span className="tip-icon">
                <EyeOff aria-hidden />
              </span>
              Keep visibility narrow
            </div>
            <div className="tip-row">
              <span className="tip-icon">
                <AlignLeft aria-hidden />
              </span>
              Add a plain summary
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
