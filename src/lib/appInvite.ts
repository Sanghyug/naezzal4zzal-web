import { track } from "./analytics.ts";
import { tryKakaoAppShare } from "./kakaoShare.ts";
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import type { Account } from './launch';
export const officialAppUrl = 'https://4zzal.com';
export const appInviteText = '네 컷 사진을 짤과 영상으로!\n친구와의 추억을 공유하는 새로운 방법, 내짤4짤';
export function appInviteData(account: Account | null, appOrigin = officialAppUrl) {
  const invite = account?.invite;
  const valid = invite?.enabled && invite.code && invite.expires > Date.now();
  return { title: '내짤4짤', text: appInviteText, url: valid ? appOrigin.replace(/\/$/, '') + '/?ref=' + encodeURIComponent(invite.code) : officialAppUrl };
}
export async function shareAppCard(): Promise<string> {
  const data = appInviteData(null);
  const text = "나도 네컷사진을 무료 움짤로 만들기";
  try {
    if (!Capacitor.isNativePlatform()) {
      try {
        if (tryKakaoAppShare({ ...data, text })) return "카카오톡에서 앱 링크 카드를 보낼 채팅방을 선택해주세요.";
      } catch { /* The system share menu can still send the public link. */ }
    }
    if (Capacitor.isNativePlatform()) {
      await Share.share({ ...data, text });
    } else if (navigator.share) {
      await navigator.share({ ...data, text });
    } else {
      await navigator.clipboard.writeText(data.url);
      return "앱 주소를 복사했어요. 움짤을 보낸 채팅방에 붙여넣어 보내세요.";
    }
    return "앱 링크를 공유했어요.";
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return "앱 링크 공유를 취소했어요.";
    return "앱 링크를 공유하지 못했어요. 4zzal.com 주소를 채팅방에 보내주세요.";
  }
}

export async function shareAppInvite(account: Account | null, appOrigin = officialAppUrl): Promise<string> {
  const data = appInviteData(account, appOrigin);
  const guidance = !account ? ' 로그인 후 친구를 초대하면 새 친구의 첫 GIF 또는 AI 영상 완성 시 2크레딧을 받을 수 있어요.' : data.url === officialAppUrl ? ' 지금은 유효한 초대 보상 링크가 없어 일반 앱 주소를 공유해요.' : '';
  try {
    if (!Capacitor.isNativePlatform()) {
      try { if (tryKakaoAppShare(data)) { track("invite_shared",{method:"kakao",outcome:"opened",invited:data.url!==officialAppUrl}); return '카카오톡 공유 화면을 열었어요.' + guidance; } } catch { /* Keep the existing share path when the SDK is unavailable. */ }
    }
    if (Capacitor.isNativePlatform()) await Share.share(data);
    else if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(data.text + '\n\n' + data.url); track("invite_shared",{method:"clipboard",outcome:"success",invited:data.url!==officialAppUrl}); return '초대 링크와 소개를 복사했어요.' + guidance; }
    track("invite_shared",{method:"web",outcome:"success",invited:data.url!==officialAppUrl});
    return '초대 링크를 공유했어요.' + guidance;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return '공유를 취소했어요. 초대 보상은 아직 지급되지 않았어요.';
    return '공유하지 못했어요. 잠시 후 다시 시도해주세요.';
  }
}
