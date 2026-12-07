import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readAcquisition, chooseSession, youtubeProfileUrl } from '../src/lib/acquisition.ts';
import { initialState, dayKst } from '../server/launch/domain.ts';
import { clientMetric, recordMetric } from '../server/launch/telemetry.ts';
import { recordFunnel, funnelReport } from '../server/launch/funnels.ts';
const now = Date.now();
const props = (extra={}) => ({analyticsVersion:'2',visitSession:randomUUID(),trafficSource:'youtube',medium:'organic_social',campaign:'channel_profile',isTest:false,...extra});
function collect(events, extra={}) {
  const state=initialState(), base=props(extra);
  for(const [event,sequence,properties={}] of events) recordMetric(state,event,'signed-browser',{...base,sequence:String(sequence),...properties}, 'event-'+sequence);
  return state;
}
const flow = [['visit',1],['photo_selected',2],['gif_completed',3,{style:'gif',outcome:'success'}],['media_shared',4,{style:'gif',outcome:'opened'}],['media_shared',5,{style:'gif',outcome:'confirmed'}]];
test('profile link, YouTube app/no referrer, paid videos and spoofed referrers are distinguished',()=>{
  assert.equal(readAcquisition(youtubeProfileUrl).trafficSource,'youtube');
  assert.equal(readAcquisition('https://4zzal.com/?utm_source=youtube&utm_medium=cpv').trafficSource,'youtube_paid');
  assert.equal(readAcquisition('https://4zzal.com/','https://m.youtube.com/shorts/a').trafficSource,'youtube');
  assert.equal(readAcquisition('https://4zzal.com/','https://youtu.be/a').trafficSource,'youtube');
  assert.equal(readAcquisition('https://4zzal.com/','https://youtube.com.evil.test/').trafficSource,'other');
  assert.equal(readAcquisition('https://4zzal.com/?utm_source=google','https://youtube.com/').trafficSource,'search');
  assert.equal(readAcquisition('https://4zzal.com/').trafficSource,'direct');
});
test('UTM input cannot store URLs, auth codes, emails, long strings or arbitrary properties',()=>{
  const input=readAcquisition('https://4zzal.com/?utm_source=youtube&utm_campaign=a%40b.com&utm_content=https%3A%2F%2Fevil.test&code=secret');
  assert.equal(input.campaign,'');assert.equal(input.content,'');
  const clean=clientMetric('visit',{...props(),source:'youtube',campaign:'a@b.com',content:'https://evil',medium:'x'.repeat(65),email:'a@b.com',code:'secret',eventId:'not-uuid'});
  for(const key of ['email','code','eventId','campaign','content','medium']) assert.equal(key in clean.properties,false);
});
test('reload and OAuth preserve campaign/session; 30 minute inactivity and new campaign create new sessions',()=>{
  const first=chooseSession(null,readAcquisition(youtubeProfileUrl),true,now,()=>randomUUID());first.sequence=6;
  const reload=chooseSession(first,readAcquisition('https://4zzal.com/?auth=return'),false,now+1000,()=>randomUUID());
  assert.equal(reload.id,first.id);assert.equal(reload.sequence,6);assert.equal(reload.campaign,'channel_profile');
  assert.notEqual(chooseSession(first,readAcquisition(youtubeProfileUrl),true,now+1800000,()=>randomUUID()).id,first.id);
  assert.notEqual(chooseSession(first,readAcquisition(youtubeProfileUrl+'&utm_content=another'),true,now+1000,()=>randomUUID()).id,first.id);
  assert.notEqual(chooseSession(first,readAcquisition(youtubeProfileUrl+'&analytics_test=1'),true,now+1000,()=>randomUUID()).id,first.id);
});
test('ordered funnel counts each visit once through reloads, repeated renders and transport retries',()=>{
  const s=collect([...flow,['visit',6],['gif_completed',7,{style:'gif',outcome:'success'}],['media_shared',8,{style:'gif',outcome:'opened'}],['media_shared',9,{style:'gif',outcome:'confirmed'}],['gif_saved',10,{style:'gif',outcome:'success'}]]);
  const row=funnelReport(s.telemetry).rows[0];
  assert.deepEqual(row.counts,{visit:1,photo:1,gif:1,shareOpened:1,shareConfirmed:1,saved:1});
  const before=JSON.stringify(s.telemetry);recordMetric(s,'visit','signed-browser',{},'event-1');assert.equal(JSON.stringify(s.telemetry),before);
});
test('out of order arrivals still use client sequence and do not infer missing steps',()=>{
  const ordered=collect(flow), shuffled=collect([flow[4],flow[2],flow[0],flow[3],flow[1]]);
  assert.deepEqual(funnelReport(shuffled.telemetry).rows[0].counts,funnelReport(ordered.telemetry).rows[0].counts);
  const partial=collect([flow[0],flow[2],flow[3],flow[4]]);
  assert.equal(funnelReport(partial.telemetry).rows[0].counts.gif,0);
});
test('share opened/cancelled does not mean confirmed; video shares do not inflate GIF funnel',()=>{
  const s=collect(flow.slice(0,4));assert.equal(funnelReport(s.telemetry).rows[0].counts.shareOpened,1);assert.equal(funnelReport(s.telemetry).rows[0].counts.shareConfirmed,0);
  const video=collect([...flow.slice(0,3),['media_shared',4,{style:'video',outcome:'opened'}],['media_shared',5,{style:'video',outcome:'confirmed'}]]);
  assert.equal(funnelReport(video.telemetry).rows[0].counts.shareOpened,0);
});
test('test traffic is separate and does not contaminate legacy daily counts; no legacy backfill',()=>{
  const s=collect(flow,{isTest:true});assert.equal(funnelReport(s.telemetry).rows[0].isTest,true);assert.equal(s.telemetry.daily,undefined);
  const legacy=initialState();recordMetric(legacy,'visit','old',{source:'direct'});assert.equal(funnelReport(legacy.telemetry).rows.length,0);
});
test('rollups survive event journal eviction, are attributed to entry day, and prune expired dedupe records',()=>{
  const s=collect(flow);s.telemetry.events={};assert.equal(funnelReport(s.telemetry).rows[0].counts.gif,1);
  const t={events:{}}, base=props(), beforeMidnight=Date.UTC(2026,11,7,14,59), afterMidnight=beforeMidnight+120000;
  recordFunnel(t,{id:'v',event:'visit',subject:'x',at:beforeMidnight,properties:{...base,sequence:'1'}});
  recordFunnel(t,{id:'p',event:'photo_selected',subject:'x',at:afterMidnight,properties:{...base,sequence:'2'}});
  assert.equal(funnelReport(t).rows[0].day,'2026-12-07');assert.equal(funnelReport(t).rows[0].counts.photo,1);
  t.events.old={id:'old',event:'visit',subject:'x',at:beforeMidnight,properties:{...base,sequence:'1'}};
  recordFunnel(t,{id:'n',event:'visit',subject:'x',at:afterMidnight+92*86400000,properties:{...props(),sequence:'1'}});
  assert.equal(t.events.old,undefined);
  assert.equal(Object.keys(t.funnel.journeys).length,1);assert.equal(funnelReport(t).rows.length,1);
});
