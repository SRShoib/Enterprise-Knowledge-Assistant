"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Sparkles,
  UploadCloud,
  UserPlus,
  UserRound
} from "lucide-react";

import { ServerStatusBanner } from "@/components/server-status-banner";
import { getStoredUser, logout } from "@/lib/auth";
import type { User } from "@/lib/types";

const links = [
  { href: "/", label: "Chat", icon: MessageSquare },
  { href: "/upload", label: "Upload", icon: UploadCloud },
  { href: "/dashboard", label: "Admin", icon: LayoutDashboard }
] as const;

function initials(fullName: string) {
  return fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, [pathname]);

  return (
    <div className="page-shell">
      <header className="panel topbar">
        <div className="brand-block">
          <div className="brand-mark">
            <Sparkles aria-hidden />
          </div>
          <div>
            <span className="brand-kicker">Enterprise</span>
            <h1 className="brand-title">Knowledge Assistant</h1>
          </div>
        </div>

        <nav className="nav-pills">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-pill ${pathname === href ? "nav-link-active" : ""}`}
            >
              <Icon aria-hidden />
              {label}
            </Link>
          ))}
          {user && (
            <Link
              href="/profile"
              className={`nav-pill ${pathname === "/profile" ? "nav-link-active" : ""}`}
            >
              <UserRound aria-hidden />
              Profile
            </Link>
          )}
          {!user && (
            <>
              <Link href="/login" className={`nav-pill ${pathname === "/login" ? "nav-link-active" : ""}`}>
                <LogIn aria-hidden />
                Login
              </Link>
              <Link href="/signup" className={`nav-pill ${pathname === "/signup" ? "nav-link-active" : ""}`}>
                <UserPlus aria-hidden />
                Sign up
              </Link>
            </>
          )}
        </nav>

        <div className="topbar-user">
          {user ? (
            <>
              <div className="avatar" aria-hidden>
                {initials(user.full_name)}
              </div>
              <div>
                <div className="topbar-user-name">{user.full_name}</div>
                <div className="muted topbar-user-role">{user.role} workspace</div>
              </div>
              <button className="btn btn-ghost btn-compact" onClick={() => logout()} type="button">
                <LogOut aria-hidden />
                Logout
              </button>
            </>
          ) : (
            <div className="muted topbar-hint">Sign in to access role-approved knowledge.</div>
          )}
        </div>
      </header>

      <ServerStatusBanner />

      <main>{children}</main>

      <footer className="app-footer">
        Enterprise Knowledge Assistant · Governed knowledge, grounded answers.
      </footer>
    </div>
  );
}
