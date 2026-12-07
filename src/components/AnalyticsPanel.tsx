import { useState } from "react";
import { youtubeProfileUrl, trafficSources } from "../lib/acquisition";
import { emptyCounts, sourceLabels } from "../lib/analyticsReport";
import type { FunnelReport, FunnelCounts, FunnelStep } from "../lib/analyticsReport";
import "./analytics.css";
const labels: [FunnelStep, string][] = [["visit", "방문"], ["photo", "사진 선택"], ["gif", "움짤 완성"], ["shareOpened", "공유 시작"], ["shareConfirmed", "공유 완료 확인"], ["saved", "보관함 저장"]];
const kstDay = (at: number) => new Date(at + 9 * 3600000).toISOString().slice(0, 10);
const add = (a: FunnelCounts, b: FunnelCounts) => { for (const [key] of labels) a[key] += b[key]; return a; };
const percent = (n: number, total: number) => total ? (100 * n / total).toFixed(1) + "%" : "—";
export default function AnalyticsPanel({ report }: { report?: FunnelReport }) {
  const [days, setDays] = useState(7), [source, setSource] = useState("all"), [tests, setTests] = useState(false), [message, setMessage] = useState("");
  const from = kstDay(Date.now() - (days - 1) * 86400000), today = kstDay(Date.now());
  const rows = (report?.rows || []).filter(row => row.day >= from && row.day <= today && row.isTest === tests && (source === "all" || row.source === source));
  const total = rows.reduce((sum, row) => add(sum, row.counts), emptyCounts());
  const campaigns = new Map<string, { label: string; counts: FunnelCounts }>();
  const daily = new Map<string, FunnelCounts>();
  for (const row of rows) {
    const key = JSON.stringify([row.source, row.medium, row.campaign, row.content]);
    const item = campaigns.get(key) || { label: [sourceLabels[row.source], row.campaign || "표식 없음", row.content, row.medium].filter(Boolean).join(" · "), counts: emptyCounts() };
    add(item.counts, row.counts); campaigns.set(key, item);
    daily.set(row.day, add(daily.get(row.day) || emptyCounts(), row.counts));
  }
  const table = (values: [string, FunnelCounts][], name: string) => <div className="nz-analytics-table" role="region" aria-label={name} tabIndex={0}><table><thead><tr><th scope="col">{name}</th>{labels.map(([key, label]) => <th scope="col" key={key}>{label}</th>)}<th scope="col">완성률</th></tr></thead><tbody>{values.map(([label, counts]) => <tr key={label}><th scope="row">{label}</th>{labels.map(([key]) => <td key={key}>{counts[key]}</td>)}<td>{percent(counts.gif, counts.visit)}</td></tr>)}</tbody></table></div>;
  return <section className="nz-analytics" aria-label="방문과 움짤 이용 통계">
    <h3>방문부터 움짤 공유까지</h3>
    <p>한국시간 · 같은 탭에서 30분 이내 이어진 활동을 한 방문으로 세어요. 새로고침과 반복 제작·공유는 단계별로 한 번만 셉니다. 사람 수와는 달라요.</p>
    <div className="nz-analytics-filters">
      <label>기간<select aria-label="기간" value={days} onChange={e => setDays(Number(e.target.value))}><option value={1}>오늘</option><option value={7}>최근 7일</option><option value={30}>최근 30일</option></select></label>
      <label>유입 경로<select aria-label="유입 경로" value={source} onChange={e => setSource(e.target.value)}><option value="all">전체</option>{trafficSources.map(s => <option key={s} value={s}>{sourceLabels[s]}</option>)}</select></label>
      <label><input type="checkbox" checked={tests} onChange={e => setTests(e.target.checked)} />검증용 방문만 보기</label>
    </div>
    <div className="nz-analytics-cards">{labels.map(([key, label]) => <div key={key}><span>{label}</span><strong>{total[key]}</strong><small>{key === "visit" ? "방문 기준" : "방문 대비 " + percent(total[key], total.visit)}</small></div>)}</div>
    <p>앞 단계를 거쳐 도달한 방문을 집계합니다. 보관함 저장은 움짤 완성 이후의 별도 지표예요. 공유 완료 확인은 기기의 완료 응답 또는 ‘친구에게 보냈어요’ 확인이며, 상대방 수신을 뜻하지 않아요.</p>
    {!rows.length ? <p role="status">선택한 조건의 새 방문 기록이 아직 없어요.</p> : <>{table([...campaigns.values()].sort((a,b) => b.counts.visit-a.counts.visit).map(x => [x.label,x.counts]), "유입·캠페인별")}{table([...daily.entries()].sort((a,b)=>b[0].localeCompare(a[0])), "날짜별")}</>}
    <p>{report?.since ? "새 집계 시작: " + new Date(report.since).toLocaleString("ko-KR", {timeZone:"Asia/Seoul"}) : "새 집계는 배포 후 첫 방문부터 시작됩니다."} · 이전 기록은 유튜브로 소급 분류하지 않습니다. 집계 보관 {report?.retentionDays || 90}일.</p>
    {report?.sessionLimitReached && <p role="alert">집계 보관 한도에 도달한 기록이 있어 방문 수가 실제보다 적을 수 있어요.</p>}
    <h4>유튜브 채널 프로필 링크</h4>
    <label>프로필용 추적 주소<input readOnly value={youtubeProfileUrl} onFocus={e=>e.target.select()} /></label>
    <button onClick={async()=>{try{await navigator.clipboard.writeText(youtubeProfileUrl);setMessage("프로필 링크를 복사했어요.");}catch{setMessage("위 주소를 선택해 복사해주세요.");}}}>프로필 링크 복사</button>
    {message && <p role="status">{message}</p>}
    <p>링크 제목: ‘내짤4짤 무료로 만들기’. 같은 프로필 링크를 쓰는 쇼츠끼리는 영상별로 구분되지 않아요.</p>
  </section>;
}
