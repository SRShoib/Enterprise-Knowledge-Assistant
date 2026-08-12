"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  Eye,
  EyeOff,
  FileSearch,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
  UserRound
} from "lucide-react";

import { loginUser, signupUser } from "@/lib/api";
import { storeAuthSession } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

type Props = {
  mode: "login" | "signup";
};

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(event.currentTarget);

    if (mode === "signup") {
      const password = String(formData.get("password") || "");
      const confirmPassword = String(formData.get("confirm_password") || "");
      if (password !== confirmPassword) {
        setLoading(false);
        setError("Passwords do not match.");
        return;
      }
    }

    try {
      if (mode === "signup") {
        await signupUser({
          full_name: String(formData.get("full_name") || ""),
          email: String(formData.get("email") || ""),
          password: String(formData.get("password") || ""),
          role: String(formData.get("role") || "Engineer")
        });
      }

      const auth = await loginUser({
        email: String(formData.get("email") || ""),
        password: String(formData.get("password") || "")
      });
      storeAuthSession(auth);
      router.push("/");
      router.refresh();
    } catch (submitError: any) {
      setError(submitError?.response?.data?.detail || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell u-mt-6">
      <section className="panel auth-card">
        <div className="eyebrow">{mode === "login" ? "Secure Access" : "Workspace Enrollment"}</div>
        <h2 className="auth-title u-mt-2">
          {mode === "login"
            ? "Welcome back to your knowledge workspace"
            : "Create a role-aware internal account"}
        </h2>
        <p className="muted">Search approved documents with citations you can trust.</p>

        <form onSubmit={handleSubmit} className="grid u-mt-5">
          {mode === "signup" && (
            <label className="field">
              <span className="field-label">Full name</span>
              <div className="input-group">
                <UserRound aria-hidden />
                <input className="input" name="full_name" placeholder="Alice Admin" required />
              </div>
            </label>
          )}

          <label className="field">
            <span className="field-label">Work email</span>
            <div className="input-group">
              <Mail aria-hidden />
              <input
                className="input"
                name="email"
                type="email"
                placeholder="name@company.com"
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label className="field">
            <span className="field-label">Password</span>
            <div className="input-group">
              <Lock aria-hidden />
              <input
                className="input"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
              />
              <button
                type="button"
                className="input-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              </button>
            </div>
          </label>

          {mode === "signup" && (
            <label className="field">
              <span className="field-label">Confirm password</span>
              <div className="input-group">
                <Lock aria-hidden />
                <input
                  className="input"
                  name="confirm_password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowConfirm((visible) => !visible)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </button>
              </div>
            </label>
          )}

          {mode === "signup" && (
            <label className="field">
              <span className="field-label">Access role</span>
              <div className="input-group">
                <ShieldCheck aria-hidden />
                <select className="select" name="role" defaultValue="Engineer">
                  {(["HR", "Engineer", "Sales"] as UserRole[]).map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          )}

          {error ? (
            <div className="form-alert alert-error" role="alert">
              <AlertCircle aria-hidden />
              <span>{error}</span>
            </div>
          ) : null}

          <button className="btn btn-primary btn-block" disabled={loading} type="submit">
            {loading ? (
              <Loader2 className="spin" aria-hidden />
            ) : mode === "login" ? (
              <LogIn aria-hidden />
            ) : (
              <UserPlus aria-hidden />
            )}
            {loading ? "Please wait..." : mode === "login" ? "Enter workspace" : "Create account"}
          </button>
        </form>
      </section>

      <aside className="panel auth-aside">
        <div>
          <div className="eyebrow">What This Workspace Does</div>
          <h3 style={{ marginTop: 8, marginBottom: 10 }}>Your team&apos;s knowledge, governed</h3>
          <p className="muted" style={{ margin: 0 }}>
            Ownership, visibility, and citations on every document.
          </p>
        </div>

        <div className="auth-metrics">
          <div className="metric-row">
            <div className="metric-icon">
              <ShieldCheck aria-hidden />
            </div>
            <div>
              <strong>Role-based retrieval</strong>
              <div className="muted" style={{ marginTop: 6 }}>
                Each role sees only approved material.
              </div>
            </div>
          </div>
          <div className="metric-row">
            <div className="metric-icon">
              <FileSearch aria-hidden />
            </div>
            <div>
              <strong>Traceable answers</strong>
              <div className="muted" style={{ marginTop: 6 }}>
                Chunk-level citations on every answer.
              </div>
            </div>
          </div>
          <div className="metric-row">
            <div className="metric-icon">
              <BarChart3 aria-hidden />
            </div>
            <div>
              <strong>Operations visibility</strong>
              <div className="muted" style={{ marginTop: 6 }}>
                Track weak answers and coverage gaps.
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
