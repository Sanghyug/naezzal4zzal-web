export const trafficSources = ["direct", "search", "kakao", "social", "youtube", "youtube_paid", "other"] as const;
export type TrafficSource = typeof trafficSources[number];
export type Acquisition = { trafficSource: TrafficSource; medium: string; campaign: string; content: string; isTest: boolean };
export const youtubeProfileUrl = "https://4zzal.com/?utm_source=youtube&utm_medium=organic_social&utm_campaign=channel_profile";
// Campaign labels only: never retain URLs, search terms, email addresses or click IDs.
export function campaignLabel(value: unknown): string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value) ? value.toLowerCase() : "";
}
export function readAcquisition(href: string, referrer = "", userAgent = ""): Acquisition {
  const url = new URL(href);
  const source = campaignLabel(url.searchParams.get("utm_source"));
  const medium = campaignLabel(url.searchParams.get("utm_medium"));
  let host = "";
  try { host = new URL(referrer).hostname; } catch { /* No referrer is normal in apps. */ }
  const isYouTube = source ? source === "youtube" || source === "yt" : /(^|\.)(youtube\.com|youtu\.be)$/.test(host);
  const paid = ["cpc", "ppc", "paid", "paid_social", "paid_video", "cpv"].includes(medium);
  let trafficSource: TrafficSource = "other";
  if (isYouTube) trafficSource = paid ? "youtube_paid" : "youtube";
  else if (["google", "naver", "bing"].includes(source) || /(^|\.)(google\.[a-z.]+|naver\.com|bing\.com)$/.test(host)) trafficSource = "search";
  else if (source === "kakao" || /(^|\.)kakao\.com$/.test(host) || (!host && /KAKAOTALK/i.test(userAgent))) trafficSource = "kakao";
  else if (["instagram", "facebook", "twitter"].includes(source) || /(^|\.)(instagram\.com|facebook\.com|twitter\.com|t\.co)$/.test(host)) trafficSource = "social";
  else if (!source && (!host || host === url.hostname)) trafficSource = "direct";
  return { trafficSource, medium, campaign: campaignLabel(url.searchParams.get("utm_campaign")), content: campaignLabel(url.searchParams.get("utm_content")), isTest: url.searchParams.get("analytics_test") === "1" || url.searchParams.get("operator") === "1" };
}
export type AnalyticsSession = Acquisition & { id: string; last: number; sequence: number };
export const analyticsSessionKey = "nz-analytics-session-v2";
export function chooseSession(previous: AnalyticsSession | null, incoming: Acquisition, explicitCampaign: boolean, now: number, id: () => string): AnalyticsSession {
  const sameCampaign = previous && (["trafficSource", "medium", "campaign", "content"] as const).every(k => previous[k] === incoming[k]);
  const valid = previous && /^[0-9a-f-]{36}$/.test(previous.id) && Number.isFinite(previous.last) && Number.isInteger(previous.sequence) && previous.sequence >= 0;
  if (valid && now >= previous.last && now - previous.last < 30 * 60 * 1000 && (!explicitCampaign || sameCampaign) && (!incoming.isTest || previous.isTest)) return { ...previous, last: now };
  return { ...incoming, id: id(), last: now, sequence: 0 };
}
