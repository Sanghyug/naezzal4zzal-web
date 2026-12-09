// Public operator details supplied by the owner for the service notices.
// Include only contact details approved for public customer support.
export const BUSINESS = {
  name: "밤나무랩",
  representative: "박상혁",
  registrationNumber: "415-08-87715",
  mailOrderRegistrationNumber: "2026-서울동작-1426",
  address: "서울특별시 동작구 상도로39길 43, 102호 (상도1동, 네스트 상도)",
  supportPhone: "010-2208-2347",
  supportEmail: "airtory@naver.com",
} as const;

export function supportMailto(subject = "내짤4짤 문의") {
  return `mailto:${BUSINESS.supportEmail}?subject=${encodeURIComponent(subject)}`;
}
