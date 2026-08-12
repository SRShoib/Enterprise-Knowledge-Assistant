"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Save,
  UserRound
} from "lucide-react";

import { changePassword, updateProfile } from "@/lib/api";
import { getStoredUser, storeAuthSession } from "@/lib/auth";
import type { User } from "@/lib/types";

function initials(fullName: string) {
  return fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function ProfileForm() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    setUser(getStoredUser());
    setReady(true);
  }, []);

  async function handleProfileSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileLoading(true);
    setProfileError("");
    setProfileMessage("");
    const formData = new FormData(event.currentTarget);

    try {
      const data = await updateProfile({
        full_name: String(formData.get("full_name") || ""),
        email: String(formData.get("email") || "")
      });
      storeAuthSession(data);
      setUser(data.user);
      setProfileMessage("Profile updated. Refreshing...");
      setTimeout(() => window.location.reload(), 1100);
    } catch (saveError: any) {
      setProfileError(saveError?.response?.data?.detail || "Unable to update profile.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPasswordLoading(true);
    setPasswordError("");
    setPasswordMessage("");
    const formData = new FormData(form);

    const newPassword = String(formData.get("new_password") || "");
    const confirmPassword = String(formData.get("confirm_password") || "");
    if (newPassword !== confirmPassword) {
      setPasswordLoading(false);
      setPasswordError("New passwords do not match.");
      return;
    }

    try {
      await changePassword({
        current_password: String(formData.get("current_password") || ""),
        new_password: newPassword
      });
      setPasswordMessage("Password updated successfully.");
      form.reset();
    } catch (saveError: any) {
      setPasswordError(saveError?.response?.data?.detail || "Unable to change password.");
    } finally {
      setPasswordLoading(false);
    }
  }

  if (!ready) {
    return (
      <div className="panel content-card">
        <div className="skeleton-stack">
          <div className="skeleton skeleton-line" style={{ width: "30%" }} />
          <div className="skeleton skeleton-line" style={{ width: "50%" }} />
          <div className="skeleton" style={{ height: 110 }} />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="panel content-card">
        <div className="eyebrow">Authentication Required</div>
        <h2 className="u-mt-2">Sign in to manage your profile.</h2>
        <div className="u-mt-4">
          <Link href="/login" className="btn btn-primary">
            <Lock aria-hidden />
            Sign in to continue
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="panel content-card">
        <div className="profile-head">
          <div className="avatar avatar-xl" aria-hidden>
            {initials(user.full_name)}
          </div>
          <div>
            <h2 style={{ margin: 0 }}>{user.full_name}</h2>
            <div className="muted" style={{ marginTop: 4 }}>
              {user.email}
            </div>
            <div className="chip-row" style={{ marginTop: 10 }}>
              <span className="role-chip">{user.role}</span>
              <span className="tag-chip">
                Member since {new Date(user.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid layout-admin-two u-mt-5">
        <section className="panel content-card">
          <div className="eyebrow">Profile Details</div>
          <h3 className="u-mt-2">Name and email</h3>

          <form onSubmit={handleProfileSave} className="grid u-mt-4">
            <label className="field">
              <span className="field-label">Full name</span>
              <div className="input-group">
                <UserRound aria-hidden />
                <input
                  className="input"
                  name="full_name"
                  defaultValue={user.full_name}
                  minLength={2}
                  required
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">Work email</span>
              <div className="input-group">
                <Mail aria-hidden />
                <input
                  className="input"
                  name="email"
                  type="email"
                  defaultValue={user.email}
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            {profileError ? (
              <div className="form-alert alert-error" role="alert">
                <AlertCircle aria-hidden />
                <span>{profileError}</span>
              </div>
            ) : null}
            {profileMessage ? (
              <div className="form-alert alert-success" role="status">
                <CheckCircle2 aria-hidden />
                <span>{profileMessage}</span>
              </div>
            ) : null}

            <button className="btn btn-primary" disabled={profileLoading} type="submit">
              {profileLoading ? <Loader2 className="spin" aria-hidden /> : <Save aria-hidden />}
              {profileLoading ? "Saving..." : "Save changes"}
            </button>
          </form>
        </section>

        <section className="panel content-card">
          <div className="eyebrow">Security</div>
          <h3 className="u-mt-2">Change password</h3>

          <form onSubmit={handlePasswordSave} className="grid u-mt-4">
            <label className="field">
              <span className="field-label">Current password</span>
              <div className="input-group">
                <KeyRound aria-hidden />
                <input
                  className="input"
                  name="current_password"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowCurrent((visible) => !visible)}
                  aria-label={showCurrent ? "Hide password" : "Show password"}
                >
                  {showCurrent ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </button>
              </div>
            </label>

            <label className="field">
              <span className="field-label">New password</span>
              <div className="input-group">
                <Lock aria-hidden />
                <input
                  className="input"
                  name="new_password"
                  type={showNew ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowNew((visible) => !visible)}
                  aria-label={showNew ? "Hide password" : "Show password"}
                >
                  {showNew ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </button>
              </div>
            </label>

            <label className="field">
              <span className="field-label">Confirm new password</span>
              <div className="input-group">
                <Lock aria-hidden />
                <input
                  className="input"
                  name="confirm_password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter the new password"
                  minLength={8}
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

            {passwordError ? (
              <div className="form-alert alert-error" role="alert">
                <AlertCircle aria-hidden />
                <span>{passwordError}</span>
              </div>
            ) : null}
            {passwordMessage ? (
              <div className="form-alert alert-success" role="status">
                <CheckCircle2 aria-hidden />
                <span>{passwordMessage}</span>
              </div>
            ) : null}

            <button className="btn btn-primary" disabled={passwordLoading} type="submit">
              {passwordLoading ? (
                <Loader2 className="spin" aria-hidden />
              ) : (
                <KeyRound aria-hidden />
              )}
              {passwordLoading ? "Updating..." : "Update password"}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
