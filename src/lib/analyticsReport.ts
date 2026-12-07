import type { TrafficSource } from "./acquisition";
export const funnelSteps = ["visit", "photo", "gif", "shareOpened", "shareConfirmed"] as const;
export type FunnelStep = typeof funnelSteps[number] | "saved";
export type FunnelCounts = Record<FunnelStep, number>;
export type FunnelRow = { day: string; source: TrafficSource; medium: string; campaign: string; content: string; isTest: boolean; counts: FunnelCounts };
export type FunnelReport = { since: number | null; rows: FunnelRow[]; retentionDays: number; sessionLimitReached: boolean };
export const sourceLabels: Record<TrafficSource, string> = { direct: "직접 방문", search: "검색", kakao: "카카오", social: "SNS", youtube: "유튜브 · 무료", youtube_paid: "유튜브 · 광고", other: "기타" };
export const emptyCounts = (): FunnelCounts => ({ visit: 0, photo: 0, gif: 0, shareOpened: 0, shareConfirmed: 0, saved: 0 });
