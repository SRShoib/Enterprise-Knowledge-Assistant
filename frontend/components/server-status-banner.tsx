"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Server } from "lucide-react";

type Status = "checking" | "waking" | "ready";

// Only show the banner if the backend hasn't answered after this long, so a
// warm backend never flashes it.
const SHOW_AFTER_MS = 1500;
const RETRY_MS = 3000;
const ATTEMPT_TIMEOUT_MS = 8000;
const READY_LINGER_MS = 2500;
const SLOW_AFTER_S = 60;

function healthUrl() {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || "";
  // "https://x.onrender.com/api/v1" -> "https://x.onrender.com/health"
  return `${base.replace(/\/api\/v\d+\/?$/, "").replace(/\/$/, "")}/health`;
}

export function ServerStatusBanner() {
  const [status, setStatus] = useState<Status>("checking");
  const [visible, setVisible] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    const showTimer = setTimeout(() => {
      if (!cancelled) {
        setStatus((current) => (current === "ready" ? current : "waking"));
        setVisible(true);
      }
    }, SHOW_AFTER_MS);

    const tick = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    async function ping() {
      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);
      try {
        const response = await fetch(healthUrl(), { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`Health check returned ${response.status}`);
        if (cancelled) return;

        clearTimeout(showTimer);
        clearInterval(tick);
        setStatus("ready");
        // If the banner was never shown (warm backend), nothing else to do.
        hideTimer = setTimeout(() => setVisible(false), READY_LINGER_MS);
      } catch {
        if (!cancelled) retryTimer = setTimeout(ping, RETRY_MS);
      } finally {
        clearTimeout(abortTimer);
      }
    }

    ping();

    return () => {
      cancelled = true;
      clearTimeout(showTimer);
      clearTimeout(retryTimer);
      clearTimeout(hideTimer);
      clearInterval(tick);
    };
  }, []);

  if (!visible) return null;

  const ready = status === "ready";

  return (
    <div
      className={`server-banner ${ready ? "server-banner-ready" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="server-banner-icon">
        {ready ? <CheckCircle2 aria-hidden /> : <Server aria-hidden />}
      </div>
      <div className="server-banner-body">
        <strong>{ready ? "Server is ready" : "Waking up the server…"}</strong>
        <span>
          {ready
            ? "You're all set — go ahead and sign in or ask a question."
            : elapsed >= SLOW_AFTER_S
              ? "Still starting — this is taking longer than usual. Hang tight, it will be ready any moment."
              : "The backend is hosted on Render's free tier and sleeps when idle. The first start can take up to a minute — please wait."}
        </span>
        {!ready && <div className="server-banner-bar" aria-hidden />}
      </div>
      {!ready && <div className="server-banner-time">{elapsed}s</div>}
    </div>
  );
}
