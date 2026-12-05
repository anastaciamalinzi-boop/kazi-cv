"use client";
// Sends anonymous analytics events (no names, no phone numbers) to /api/track.
import { AFFILIATES, REF_COOKIE, isAffiliate } from "./affiliates-config";

const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export function visitorId(): string {
  return safe(() => {
    let id = localStorage.getItem("pk_vid");
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
      localStorage.setItem("pk_vid", id);
    }
    return id;
  }, "anon00000000");
}

export const device = (): "mobile" | "desktop" =>
  safe(() => (window.matchMedia("(max-width: 768px)").matches ? "mobile" : "desktop"), "desktop");

/** Where this visit came from: partner link, ?utm_source, the referring site, or direct. */
function detectSource(): string {
  const code = document.cookie.match(new RegExp(`(?:^|;\\s*)${REF_COOKIE}=([a-z0-9]+)`))?.[1];
  const utm = new URLSearchParams(location.search).get("utm_source");
  if (utm) return utm.slice(0, 40);
  const ref = document.referrer ? safe(() => new URL(document.referrer).hostname, "") : "";
  if (ref && !ref.endsWith(location.hostname)) {
    if (/google\./.test(ref)) return "Google";
    if (/facebook|fb\./.test(ref)) return "Facebook";
    if (/instagram/.test(ref)) return "Instagram";
    if (/whatsapp|wa\.me/.test(ref)) return "WhatsApp";
    if (/tiktok/.test(ref)) return "TikTok";
    if (/youtube|youtu\.be/.test(ref)) return "YouTube";
    if (/t\.co|twitter|x\.com/.test(ref)) return "X (Twitter)";
    if (/linkedin/.test(ref)) return "LinkedIn";
    return ref.replace(/^www\./, "").slice(0, 40);
  }
  if (isAffiliate(code)) return AFFILIATES[code].name;
  return "Moja kwa moja";
}

/** The visitor's source, remembered for 30 days (a new non-direct source replaces it). */
export function source(): string {
  return safe(() => {
    const now = detectSource();
    const saved = JSON.parse(localStorage.getItem("pk_src") ?? "null") as { s: string; t: number } | null;
    if (now !== "Moja kwa moja" || !saved || Date.now() - saved.t > 30 * 86_400_000) {
      if (now !== "Moja kwa moja" || !saved) localStorage.setItem("pk_src", JSON.stringify({ s: now, t: Date.now() }));
      return now;
    }
    return saved.s;
  }, "Moja kwa moja");
}

export function track(event: string, props?: Record<string, string>) {
  const body = JSON.stringify({ event, vid: visitorId(), path: location.pathname, props });
  safe(() => {
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
    }
  }, undefined);
}

export function startSession() {
  safe(() => {
    if (sessionStorage.getItem("pk_session")) return;
    sessionStorage.setItem("pk_session", "1");
    const body = JSON.stringify({ event: "session_start", vid: visitorId(), path: location.pathname, source: source(), device: device() });
    navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }));
  }, undefined);
}
