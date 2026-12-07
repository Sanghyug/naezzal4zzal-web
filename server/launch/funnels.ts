import { createHash } from "node:crypto";
import { dayKst } from "./domain.ts";
import { campaignLabel, trafficSources } from "../../src/lib/acquisition.ts";
import type { TrafficSource } from "../../src/lib/acquisition.ts";
import { emptyCounts, funnelSteps } from "../../src/lib/analyticsReport.ts";
import type { FunnelStep, FunnelRow, FunnelReport } from "../../src/lib/analyticsReport.ts";
import type { MetricEvent, TelemetryState } from "./telemetry.ts";
type Journey = { at: number; day: string; bucket: string; sequences: Partial<Record<FunnelStep, number[]>>; counted: FunnelStep[] };
export type FunnelState = { since: number; journeys: Record<string, Journey>; days: Record<string, Record<string, FunnelRow>>; sessionLimitReached?: boolean; cleanedDay?: string };
export function recordFunnel(telemetry: TelemetryState, event: MetricEvent) {
  const p = event.properties;
  if (p.analyticsVersion !== "2" || typeof p.visitSession !== "string" || !/^[0-9a-f-]{36}$/.test(p.visitSession)) return;
  const sequence = Number(p.sequence);
  if (!Number.isSafeInteger(sequence) || sequence < 1) return;
  let step: FunnelStep | undefined;
  if (event.event === "visit") step = "visit";
  if (event.event === "photo_selected") step = "photo";
  if (event.event === "gif_completed" && p.outcome === "success") step = "gif";
  if (event.event === "gif_saved" && p.outcome === "success") step = "saved";
  if (event.event === "media_shared" && p.style === "gif") {
    if (p.outcome === "opened") step = "shareOpened";
    if (p.outcome === "confirmed") step = "shareConfirmed";
  }
  if (!step) return;
  const state = (telemetry.funnel ??= { since: event.at, journeys: {}, days: {} });
  const today = dayKst(event.at);
  if (state.cleanedDay !== today) {
    for (const [id, old] of Object.entries(telemetry.events)) if (old.properties.analyticsVersion === "2" && old.at < event.at - 31 * 86400000) delete telemetry.events[id];
    for (const [key, j] of Object.entries(state.journeys)) if (j.at < event.at - 31 * 86400000) delete state.journeys[key];
    const cutoff = dayKst(event.at - 89 * 86400000);
    for (const day of Object.keys(state.days)) if (day < cutoff) delete state.days[day];
    state.cleanedDay = today;
  }
  const key = createHash("sha256").update(event.subject + ":" + p.visitSession).digest("hex");
  let journey = state.journeys[key];
  if (!journey) {
    // Refuse excess sessions rather than evicting dedupe keys and overcounting.
    if (Object.keys(state.journeys).length >= 10000) { state.sessionLimitReached = true; return; }
    const source = trafficSources.includes(p.trafficSource as TrafficSource) ? p.trafficSource as TrafficSource : "other";
    const row: FunnelRow = { day: today, source, medium: campaignLabel(p.medium), campaign: campaignLabel(p.campaign), content: campaignLabel(p.content), isTest: p.isTest === true, counts: emptyCounts() };
    const daily = (state.days[today] ??= {});
    let bucket = JSON.stringify([row.source, row.medium, row.campaign, row.content, row.isTest]);
    if (!daily[bucket] && Object.keys(daily).length >= 200) {
      row.medium = ""; row.campaign = "other_campaigns"; row.content = "";
      bucket = JSON.stringify([row.source, row.medium, row.campaign, row.content, row.isTest]);
    }
    daily[bucket] ??= row;
    journey = state.journeys[key] = { at: event.at, day: today, bucket, sequences: {}, counted: [] };
  }
  const seqs = (journey.sequences[step] ??= []);
  if (!seqs.includes(sequence)) { seqs.push(sequence); seqs.sort((a, b) => a - b); if (seqs.length > 64) seqs.pop(); }
  const counts = state.days[journey.day]?.[journey.bucket]?.counts;
  if (!counts) return;
  let previous = 0;
  let gifSequence = 0;
  for (const next of funnelSteps) {
    const n = journey.sequences[next]?.find(n => n > previous);
    if (!n) break;
    previous = n;
    if (next === "gif") gifSequence = n;
    if (!journey.counted.includes(next)) { journey.counted.push(next); counts[next]++; }
  }
  if (gifSequence && journey.sequences.saved?.some(n => n > gifSequence) && !journey.counted.includes("saved")) { journey.counted.push("saved"); counts.saved++; }
}
export function funnelReport(telemetry?: TelemetryState): FunnelReport {
  const state = telemetry?.funnel;
  return { since: state?.since ?? null, rows: Object.values(state?.days || {}).flatMap(Object.values), retentionDays: 90, sessionLimitReached: Boolean(state?.sessionLimitReached) };
}
