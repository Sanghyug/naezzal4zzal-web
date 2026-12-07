import { analyticsSessionKey, chooseSession, readAcquisition } from "./acquisition.ts";
import type { AnalyticsSession } from "./acquisition.ts";
type Event = "visit" | "photo_selected" | "photo_extraction" | "gif_completed" | "gif_saved" | "invite_shared" | "media_shared";
type Properties = Record<string, string | boolean>;
let session: AnalyticsSession | null = null;
let delivery = Promise.resolve();
const pending: { event: Event; properties: Properties }[] = [];
function persist() {
  try { sessionStorage.setItem(analyticsSessionKey, JSON.stringify(session)); } catch { /* In-memory tracking still works. */ }
}
function startSession() {
  let previous = session;
  if (!previous) {
    try { previous = JSON.parse(sessionStorage.getItem(analyticsSessionKey) || "null"); } catch { /* Private mode / invalid storage. */ }
  }
  const url = new URL(location.href);
  const incoming = readAcquisition(url.href, document.referrer, navigator.userAgent);
  session = chooseSession(previous, incoming, url.searchParams.has("utm_source"), Date.now(), () => crypto.randomUUID());
  persist();
}
function send(event: Event, properties: Properties) {
  if (!session) return;
  session.last = Date.now();
  const body = JSON.stringify({ action: "analytics", event, properties: {
    ...properties, trafficSource: session.trafficSource, medium: session.medium, campaign: session.campaign,
    content: session.content, isTest: session.isTest, visitSession: session.id,
    sequence: String(++session.sequence), analyticsVersion: "2", eventId: crypto.randomUUID(),
    ...(event === "visit" ? { source: session.trafficSource } : {}),
  } });
  persist();
  // Ordered delivery and stable event IDs make a retry safe for counts.
  delivery = delivery.then(async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch((import.meta.env.VITE_API_BASE_URL || "") + "/api/launch", {
          method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
          body, keepalive: true, signal: AbortSignal.timeout(6000),
        });
        if (response.ok || response.status < 500) return;
      } catch { /* Retry once; analytics must never block editing. */ }
    }
  }).catch(() => {});
}
export function track(event: Event, properties: Properties = {}) {
  if (import.meta.env?.VITE_LAUNCH_ENABLED !== "1") return;
  if (event === "visit") startSession();
  if (!session) {
    if (pending.length < 20) pending.push({ event, properties });
    return;
  }
  if (Date.now() - session.last >= 30 * 60 * 1000) {
    startSession();
    if (event !== "visit") send("visit", {});
  }
  send(event, properties);
  for (const item of pending.splice(0)) send(item.event, item.properties);
}
export function acquisitionSource() {
  return readAcquisition(location.href, document.referrer, navigator.userAgent).trafficSource;
}
