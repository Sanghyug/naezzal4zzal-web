import { BUSINESS } from '../lib/business';

// Public facts shared by the HTML sent to crawlers and the visible app home.
// Update the launch notice when AI access / paid sales open to everyone.
export const SITE = {
  origin: 'https://4zzal.com',
  name: '내짤4짤',
  updated: '2026-11-29',
  title: '내짤4짤 | 네컷사진으로 무료 GIF 만들기',
  description: '종이 네컷사진을 촬영하거나 불러와 네 장면이 이어지는 무료 GIF로 만들고 저장·공유하세요. 밤나무랩의 내짤4짤 사용법과 AI 영상 이용 안내를 확인하세요.',
  status: '기본 사진 편집과 GIF 제작은 로그인 없이 무료로 이용할 수 있습니다. AI 영상은 현재 지정된 계정으로 시험 운영 중이며, 일반 공개와 유료 결제는 준비 중입니다.',
} as const;

export const FAQ = [
  { q: '내짤4짤은 어떤 서비스인가요?', a: '내짤4짤(4zzal)은 밤나무랩이 운영하는 네컷사진 편집 웹앱입니다. 종이 네컷사진 한 장을 촬영하거나 사진 파일을 불러와 각 장면을 나눈 뒤, 순서대로 움직이는 GIF로 만들고 기기에 저장하거나 공유할 수 있습니다.' },
  { q: 'GIF를 만들 때 가입이나 결제가 필요한가요?', a: '사진 편집과 기본 GIF 제작은 로그인 없이 무료로 이용할 수 있습니다. 카카오 로그인은 계정과 크레딧, AI 제작 내역 등 계정 기능에 사용합니다. GIF 제작을 위해 AI 영상 기능을 이용할 필요는 없습니다.' },
  { q: '일반 GIF와 AI 영상은 어떻게 다른가요?', a: 'GIF는 사진의 장면들을 순서대로 보여주는 움직이는 이미지입니다. AI 영상은 사진을 바탕으로 표정이나 동작을 새로 생성하는 별도 기능입니다. 준비 중인 AI 영상은 5초 무음 MP4이며, 실사와 손그림 애니메이션 스타일을 제공합니다. AI가 만든 얼굴·손·동작은 원본과 다를 수 있습니다.' },
  { q: 'AI 영상은 지금 누구나 만들 수 있나요?', a: SITE.status },
  { q: 'AI 영상의 예정 가격은 얼마인가요?', a: '현재 앱에 안내된 유료 판매 예정 가격은 10크레딧 3,900원입니다. 실사 영상은 1편에 1크레딧, 손그림 애니메이션은 1편에 3크레딧입니다. 현재 실제 결제는 비활성화되어 있으며, 판매 시작 시 앱의 상품·이용약관과 환불 안내를 확인해야 합니다.' },
  { q: '어떤 사진을 준비하면 좋나요?', a: '네 장면이 모두 보이는 네컷사진을 준비하세요. 1×4 세로형 또는 2×2 배열의 사진을 가능한 한 정면에서 촬영하고, 빛 반사와 손가락 가림을 피해주세요. 사진 테두리를 화면에 모두 담으면 영역을 맞추기 쉽습니다. 이미지 파일은 25MB 이하로 준비해주세요.' },
  { q: '사진 영역이 잘못 잡히면 어떻게 하나요?', a: '편집 화면의 네 컷 미리보기를 확인하고, 상세 조정에서 사진마다 영역을 직접 맞춰주세요. 프레임이나 종이 여백이 장면에 들어가지 않도록 확인한 뒤 GIF를 만들면 됩니다.' },
  { q: '사진은 외부 서버로 전송되나요?', a: '무료 GIF용 네 컷의 위치를 찾기 위해 동의 후 분석용 사진 한 장을 앱 서버와 OpenAI로 보냅니다. 이후 기본 GIF는 기기 안에서 만듭니다. AI 영상을 만들 때에는 사진과 제작에 필요한 정보가 앱 서버와 OpenAI·HeyGen 등 관련 제공업체로 전송될 수 있습니다. 초대 보상 완료 확인을 선택하면 완성 GIF를 서버에서 검증합니다. 이용 전 앱의 사진·개인정보 안내를 확인해주세요.' },
  { q: '카카오톡으로 공유하거나 나중에 다시 볼 수 있나요?', a: '완성한 GIF를 기기에 저장한 뒤 카카오톡 등 원하는 앱에서 파일로 보낼 수 있습니다. 브라우저가 파일 공유를 지원하면 공유 메뉴를 이용할 수 있습니다. 기기 보관함은 브라우저 데이터 삭제나 기기 변경으로 사라질 수 있으니 소중한 결과물은 따로 저장해주세요.' },
  { q: '내짤4짤은 누가 운영하고 어디로 문의하나요?', a: `${BUSINESS.name}(대표 ${BUSINESS.representative})이 운영합니다. 서비스·환불·사진 삭제 관련 문의는 ${BUSINESS.supportEmail}로 보내주세요. 다른 사람의 사진은 당사자의 허락을 받고 사용해주세요.` },
] as const;

export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}
const e = escapeHtml;
const links = '<a href="/about/">서비스 소개</a><a href="/guide/">네컷사진 GIF 만들기</a><a href="/faq/">자주 묻는 질문</a>';

export function homeInfoHtml() {
  return `<section class="nz-discovery" aria-labelledby="nz-discovery-title"><h1 id="nz-discovery-title">네컷사진으로 무료 GIF 만들기</h1><p>내짤4짤(4zzal)은 네컷사진의 네 장면을 움직이는 GIF로 만들어 저장하고 공유하는 웹앱입니다.</p><p class="nz-discovery-note">${e(SITE.status)}</p><nav aria-label="내짤4짤 사용 안내">${links}</nav></section>`;
}

export const SEARCH_PAGES = [
  {
    path: '/about/', title: '내짤4짤 소개 | 네컷사진의 추억을 움직이는 GIF로', heading: '네컷사진의 추억을, 다시 움직이게',
    description: '밤나무랩이 운영하는 내짤4짤(4zzal)의 무료 네컷사진 GIF 제작과 AI 영상 준비 현황, 운영자 및 문의 정보를 소개합니다.',
    body: `<p class="nz-site-lead">서랍에 넣어둔 네컷사진도, 휴대전화에 저장한 한 장의 사진도. 내짤4짤에서 네 장면이 이어지는 작은 움직임으로 다시 만나보세요.</p><h2>내짤4짤은 무엇인가요?</h2><p>${e(FAQ[0].a)}</p><h2>무료 GIF와 AI 영상</h2><p>${e(FAQ[2].a)}</p><p class="nz-site-notice">${e(SITE.status)}</p><h2>사진을 고르고, 맞추고, 공유하세요</h2><ol><li>종이 네컷사진을 촬영하거나 사진 파일을 불러옵니다.</li><li>각 장면의 영역을 확인하고 필요한 부분을 조정합니다.</li><li>무료 GIF를 만든 뒤 기기에 저장하고 친구에게 공유합니다.</li></ol><p><a href="/guide/">사진 준비부터 저장까지 사용법 보기</a></p><h2>사진 속 사람을 함께 생각해주세요</h2><p>본인 사진이나 사용 허락을 받은 사진으로 만들어주세요. AI가 생성한 장면은 실제로 있었던 일과 다를 수 있습니다. 사진 전송 여부와 보관에 관한 설명은 <a href="/faq/#question-8">사진 처리 안내</a>에서 확인할 수 있습니다.</p><h2>밤나무랩이 만듭니다</h2><p>${e(BUSINESS.name)}은 사진 속 추억을 더 쉽게 꺼내보고 나눌 수 있도록 내짤4짤을 운영합니다. 공식 서비스 주소는 <a href="https://4zzal.com/">4zzal.com</a>입니다.</p>`,
    type: 'AboutPage',
  },
  {
    path: '/guide/', title: '네컷사진 GIF 만드는 방법 | 내짤4짤 사용법', heading: '네컷사진으로 GIF 만드는 방법',
    description: '종이 네컷사진 촬영, 1×4·2×2 사진 영역 조정, 무료 GIF 제작과 카카오톡 공유까지 내짤4짤의 사용 순서를 안내합니다.',
    body: `<p class="nz-site-lead">별도 앱 설치나 로그인 없이 웹브라우저에서 기본 GIF를 만들 수 있습니다.</p><h2>1. 네 장면이 잘 보이게 준비하기</h2><p>${e(FAQ[5].a)}</p><h2>2. 사진 찍기 또는 불러오기</h2><p><a href="/">내짤4짤 홈</a>에서 사진 찍기 또는 사진 불러오기를 선택하세요. 종이 사진은 평평한 곳에 놓고 카메라를 사진과 평행하게 맞추면 좋습니다. 기기와 브라우저에 따라 카메라 권한 확인이 나타날 수 있습니다.</p><h2>3. 네 컷 미리보기 확인하기</h2><p>${e(FAQ[6].a)}</p><p>전송 안내를 확인하고 동의하면 AI가 네 컷을 찾아 순서대로 정렬합니다.</p><h2>4. 무료 GIF 만들기</h2><p>편집을 마친 뒤 무료 GIF 만들기 영역에서 결과를 생성합니다. 네 장면의 순서와 움직임을 확인하고, 필요한 경우 편집 설정을 조정해 다시 만들어보세요. AI 영상 제작과 GIF 제작은 별도 기능입니다.</p><h2>5. 저장하고 공유하기</h2><p>${e(FAQ[8].a)}</p><h2>결과가 기대와 다를 때</h2><ul><li>얼굴이나 사진 끝이 잘리면 각 장면의 영역을 넓혀보세요.</li><li>종이 여백이 많이 보이면 상세 조정에서 테두리를 사진에 맞추세요.</li><li>빛 반사가 심하거나 사진이 흐리면 원본을 다시 촬영하세요.</li><li>공유 창에서 파일 전송이 지원되지 않으면 기기에 저장한 뒤 원하는 앱에서 첨부하세요.</li></ul><h2>AI 영상도 궁금하다면</h2><p>${e(SITE.status)}</p><p><a href="/faq/">GIF와 AI 영상의 차이·예정 가격·사진 처리 방식 보기</a></p>`,
    type: 'WebPage',
  },
  {
    path: '/faq/', title: '내짤4짤 FAQ | 무료 GIF·AI 영상·사진 처리 안내', heading: '내짤4짤 자주 묻는 질문',
    description: '무료 GIF와 AI 영상의 차이, 로그인, 유료 판매 준비 상태, 예정 가격, 사진 전송과 저장·공유 방법을 확인하세요.',
    body: FAQ.map((item, i) => `<section id="question-${i + 1}"><h2>${e(item.q)}</h2><p>${e(item.a)}</p></section>`).join(''),
    type: 'FAQPage',
  },
] as const;

export function structuredData(path = '/') {
  const page = SEARCH_PAGES.find(item => item.path === path);
  const url = SITE.origin + path;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': SITE.origin + '/#organization', name: BUSINESS.name, url: SITE.origin + '/about/', logo: SITE.origin + '/bamnamulab-logo.png', email: BUSINESS.supportEmail },
      { '@type': 'WebSite', '@id': SITE.origin + '/#website', url: SITE.origin + '/', name: SITE.name, alternateName: '4zzal', inLanguage: 'ko-KR', publisher: { '@id': SITE.origin + '/#organization' } },
      ...(page ? [{ '@type': page.type, '@id': url + '#page', url, name: page.title, description: page.description, inLanguage: 'ko-KR', isPartOf: { '@id': SITE.origin + '/#website' }, dateModified: SITE.updated,
        ...(page.type === 'FAQPage' ? { mainEntity: FAQ.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } })) } : {}),
      }] : [{ '@type': 'WebApplication', '@id': SITE.origin + '/#app', name: SITE.name, alternateName: '4zzal', url, description: SITE.description, applicationCategory: 'MultimediaApplication', operatingSystem: 'Web browser', inLanguage: 'ko-KR', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', name: '기본 GIF 제작', price: '0', priceCurrency: 'KRW' }, featureList: ['네컷사진 영역 편집', '로그인 없이 무료 GIF 제작', '기기에 저장 및 공유'], publisher: { '@id': SITE.origin + '/#organization' } }]),
    ],
  };
}

export function jsonLd(path = '/') {
  return `<script type="application/ld+json">${JSON.stringify(structuredData(path)).replace(/</g, '\\u003c')}</script>`;
}

export function renderSearchPage(page: typeof SEARCH_PAGES[number]) {
  const url = SITE.origin + page.path;
  return `<!doctype html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(page.title)}</title><meta name="description" content="${e(page.description)}"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="${url}"><link rel="icon" type="image/png" sizes="32x32" href="/icons/4-play-v1-32.png"><link rel="icon" type="image/png" sizes="48x48" href="/icons/4-play-v1-48.png"><link rel="stylesheet" href="/site-info.css"><meta property="og:type" content="website"><meta property="og:site_name" content="${SITE.name}"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${e(page.title)}"><meta property="og:description" content="${e(page.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE.origin}/share-card-v7.png"><meta name="twitter:card" content="summary_large_image">${jsonLd(page.path)}</head><body class="nz-site-page"><header class="nz-site-header"><a href="/" aria-label="내짤4짤 홈"><img src="/launch/logo.png" alt="내짤4짤" width="188" height="60"></a><nav aria-label="주요 메뉴">${links}</nav></header><main id="main"><p class="nz-site-eyebrow">내짤4짤 · 4zzal</p><h1>${e(page.heading)}</h1>${page.body}<p class="nz-site-updated">안내 업데이트: ${SITE.updated}</p><a class="nz-site-cta" href="/">무료 GIF 만들러 가기</a></main><footer class="nz-site-footer"><p>${e(BUSINESS.name)} · 대표 ${e(BUSINESS.representative)} · 사업자등록번호 ${e(BUSINESS.registrationNumber)}</p><p>통신판매업 신고번호 ${e(BUSINESS.mailOrderRegistrationNumber)}</p><p>${e(BUSINESS.address)}</p><p>전화 <a href="tel:${e(BUSINESS.supportPhone)}">${e(BUSINESS.supportPhone)}</a></p><p>문의 <a href="mailto:${BUSINESS.supportEmail}">${BUSINESS.supportEmail}</a></p><nav aria-label="하단 메뉴"><a href="/">앱 홈</a>${links}</nav></footer></body></html>`;
}

export function sitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...SEARCH_PAGES.map(page => page.path)].map(path => `  <url><loc>${SITE.origin}${path}</loc><lastmod>${SITE.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`;
}
