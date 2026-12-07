import {test,expect} from '@playwright/test';
import {youtubeProfileUrl} from '../../src/lib/acquisition.ts';
const live=Boolean(process.env.ANALYTICS_TEST_BASE_URL);
const runLabel='verify_'+Date.now();
const query='?'+new URL(youtubeProfileUrl).searchParams.toString()+'&analytics_test=1&utm_content='+runLabel;

test('YouTube landing → photo → GIF → saved → share confirmation persists, excludes tests, deduplicates reload',async({page,request})=>{
  const received=[], errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',async r=>{if(r.request().method()==='POST'&&r.url().includes('/api/launch')){const body=r.request().postDataJSON();if(body.action==='analytics')received.push({...body,status:r.status()});}});
  // Synthetic photo analysis only; the app renders the actual GIF and sends real analytics requests.
  await page.route('**/api/extract-cells',r=>r.fulfill({json:{layout:'1x4',cells:[0,1,2,3].map(i=>({x:350,y:10+i*250,width:300,height:230}))}}));
  await page.goto('/'+query);
  await expect(page.getByRole('button',{name:'🖼️ 불러오기'})).toBeVisible();
  await expect.poll(()=>received.some(r=>r.event==='visit'&&r.status===200)).toBe(true);
  const original=received.find(r=>r.event==='visit').properties;
  expect(original.trafficSource).toBe('youtube');expect(original.campaign).toBe('channel_profile');expect(original.isTest).toBe(true);
  await page.reload();
  await expect.poll(()=>received.filter(r=>r.event==='visit').length).toBe(2);
  expect(received.filter(r=>r.event==='visit')[1].properties.visitSession).toBe(original.visitSession);
  await expect(page.getByRole('button',{name:'🖼️ 불러오기'})).toBeVisible();
  const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=1200;const x=c.getContext('2d');['pink','lightblue','lightgreen','orange'].forEach((v,i)=>{x.fillStyle=v;x.fillRect(0,i*300,400,300);x.fillStyle='#333';x.font='60px sans-serif';x.fillText(String(i+1),180,i*300+160);});return c.toDataURL().split(',')[1];});
  await page.locator('input[type=file]').nth(1).setInputFiles({name:'synthetic-four-cuts.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.getByRole('button',{name:'사진 전송에 동의하고 AI로 찾기'}).click();
  await expect(page.getByRole('heading',{name:'AI가 찾은 네 컷'})).toBeVisible();
  await page.getByRole('button',{name:'움짤 만들기',exact:true}).click();
  await page.getByRole('button',{name:'헐레벌떡 GIF',exact:true}).click();
  await page.getByRole('button',{name:/기본 핑크 프레임/}).click();
  await expect(page.getByRole('button',{name:'보관함에 저장하기'})).toBeVisible({timeout:45000});
  await page.getByRole('button',{name:'보관함에 저장하기'}).click();
  // Desktop download fallback, no message is sent to any recipient.
  await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:undefined}));
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'공유하기',exact:true}).click();await download;
  await expect(page.getByRole('button',{name:'친구에게 보냈어요 · 보상 받기'})).toBeVisible();
  await expect.poll(()=>received.some(r=>r.event==='media_shared'&&r.properties.outcome==='opened')).toBe(true);
  expect(received.filter(r=>r.properties.outcome==='confirmed')).toHaveLength(0);
  await page.getByRole('button',{name:'친구에게 보냈어요 · 보상 받기'}).click();
  await expect.poll(()=>received.some(r=>r.event==='media_shared'&&r.properties.outcome==='confirmed'&&r.status===200)).toBe(true);
  for(const r of received){expect(r.status).toBe(200);expect(r.properties.trafficSource).toBe('youtube');expect(r.properties.visitSession).toBe(original.visitSession);expect(r.properties.isTest).toBe(true);}
  expect(received.some(r=>r.event==='gif_completed')).toBe(true);expect(received.some(r=>r.event==='gif_saved')).toBe(true);
  await page.screenshot({path:'artifacts/launch/analytics-gif.png',fullPage:true});
  console.log('VERIFIED_SESSION',JSON.stringify({visitSession:original.visitSession,content:runLabel,events:received.map(x=>({event:x.event,outcome:x.properties.outcome,status:x.status}))}));
  if(!live){
    await request.post('/api/launch',{headers:{Authorization:'Bearer demo-operator'},data:{action:'login'}});
    const response=await request.post('/api/launch',{headers:{Authorization:'Bearer demo-operator'},data:{action:'admin',operation:'inspect'}});
    expect(response.ok()).toBe(true);const report=await response.json();
    const row=report.analytics.funnel.rows.find(x=>x.isTest&&x.campaign==='channel_profile'&&x.content===runLabel);
    expect(row.counts).toEqual({visit:1,photo:1,gif:1,shareOpened:1,shareConfirmed:1,saved:1});
    const denied=await request.post('/api/launch',{data:{action:'admin',operation:'inspect'}});expect(denied.status()).toBeGreaterThanOrEqual(400);
  }
  expect(errors).toEqual([]);
});

test('operator dashboard filters test traffic, displays link and fits mobile/desktop',async({page})=>{
  test.skip(live,'Production admin requires the owner account; no impersonation.');
  await page.goto('/?operator=1');
  await page.getByRole('button',{name:'내 크레딧',exact:true}).click();
  await page.getByLabel('체험 계정 이름').fill('operator');await page.getByRole('button',{name:'모의 계정으로 로그인'}).click();
  await page.getByRole('button',{name:'크레딧 닫기'}).click();
  await page.getByRole('button',{name:'방문 통계·설정·주문 조회',exact:true}).click();
  const panel=page.getByRole('region',{name:'방문과 움짤 이용 통계'});
  await expect(panel).toBeVisible();await expect(panel.getByText('선택한 조건의 새 방문 기록이 아직 없어요.')).toBeVisible();
  await panel.getByLabel('검증용 방문만 보기').check();await panel.getByLabel('유입 경로',{exact:true}).selectOption('youtube');
  await expect(panel.getByRole('rowheader',{name:/channel_profile/}).first()).toBeVisible();
  await expect(panel.getByLabel('프로필용 추적 주소')).toHaveValue(youtubeProfileUrl);
  for(const width of [360,390,430,1280]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(width===360)await panel.screenshot({path:'artifacts/launch/analytics-dashboard-mobile.png'});}
  await page.screenshot({path:'artifacts/launch/analytics-dashboard.png',fullPage:true});
});
