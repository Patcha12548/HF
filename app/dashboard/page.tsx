"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { beginLiffLogin, initLiff, isLocalDevelopment, liffToken } from "@/lib/liff-client";
import { PatientHeader } from "@/components/patient-header";
import { Icon } from "@/components/icon";
import { statusLabels } from "@/lib/health";
import type { HealthEntry } from "@/lib/types";

type Snapshot = { today: string; todayEntry: HealthEntry | null; recent: HealthEntry[]; status: Record<string, string> | null };
export default function DashboardPage() {
  const [data, setData] = useState<Snapshot | null>(null); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  useEffect(() => { if (isLocalDevelopment()) { setError("เปิดผ่าน LIFF เพื่อเข้าสู่ระบบ LINE"); return; } initLiff().then(async (liff) => {
    if (!liff.isLoggedIn()) { setError("กรุณาเข้าสู่ระบบ LINE เพื่อดูข้อมูล"); return; }
    const accessToken = liffToken(liff);
    const response = await fetch("/api/entries", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }); const result = await response.json();
    if (!response.ok) throw new Error(result.error); setData(result);
  }).catch((e) => setError(e.message)); }, []);
  async function login() { try { await beginLiffLogin(); } catch (e) { setError(e instanceof Error ? e.message : "เชื่อมต่อ LINE ไม่สำเร็จ"); } }
  useEffect(() => { setSaved(new URLSearchParams(window.location.search).has("saved")); }, []);
  const guidance = overallGuidanceFor(data?.status?.overall);
  return <><PatientHeader current="dashboard" /><main className="patient-main dashboard-main">
    {saved && <div className="success-banner"><Icon name="check" />บันทึกข้อมูลเรียบร้อยแล้ว</div>}
    {!data ? <div className="loading-box">{error ? <><p>{error}</p><button className="primary-button" onClick={login}>เข้าสู่ระบบด้วย LINE</button></> : "กำลังโหลดข้อมูลสุขภาพ…"}</div> : <>
      <div className="dash-heading"><div className="dash-intro"><span className="section-icon calendar-art"><Icon name="calendar" size={58} /></span><div><p className="date-line">{dateText(data.today)}</p><h1>สุขภาพของฉัน</h1><p className="muted">บันทึกวันนี้ ช่วยให้เห็นการเปลี่ยนแปลงของร่างกาย</p></div></div><Link className="primary-button" href="/from">{data.todayEntry ? "แก้ไขบันทึกวันนี้" : "บันทึกสุขภาพวันนี้"}<Icon name="arrow" /></Link></div>
      {!data.todayEntry ? <section className="empty-state"><span className="section-icon calendar-art"><Icon name="calendar" size={58} /></span><h2>วันนี้ยังไม่ได้บันทึกสุขภาพ</h2><p>บันทึกข้อมูลวันนี้เพื่อดูแนวโน้มและสถานะสุขภาพของคุณ</p><Link href="/from" className="primary-button">เริ่มบันทึกวันนี้<Icon name="arrow" /></Link></section> : <>
        <section className={`overall-panel status-${data.status?.overall}`}><div><p className="panel-label">สถานะสุขภาพวันนี้</p><h2>{statusLabels[data.status?.overall as keyof typeof statusLabels]}</h2><p>{guidance?.summary ?? (data.status?.overall === "see_doctor" ? "กรุณาติดต่อทีมดูแลหรือพบแพทย์โดยเร็ว" : "สรุปจากข้อมูลที่คุณบันทึกวันนี้")}</p>{guidance && <div className="overall-guidance"><strong>คำแนะนำ</strong><ul>{guidance.recommendations.map((item) => <li key={item}>{item}</li>)}</ul></div>}</div><span className="overall-icon"><Icon name={data.status?.overall === "excellent" || data.status?.overall === "good" ? "heart" : "activity"} size={32} /></span></section>
        <div className="dashboard-grid"><section className="content-panel chart-panel"><div className="panel-heading"><div><h2>แนวโน้มน้ำหนัก</h2><p className="muted">บันทึก 3 ครั้งล่าสุด · กิโลกรัม</p></div><span className="mini-label">{data.todayEntry.weight.toFixed(1)} กก.</span></div><WeightChart entries={data.recent} /></section>
          <section className="content-panel status-list"><h2>สรุปอาการวันนี้</h2><StatusRow label="น้ำหนัก" status={data.status?.weight} value={`${data.todayEntry.weight.toFixed(1)} กก.`} /><StatusRow label="ความเหนื่อย" status={data.status?.breathlessness} value={breathLabel(data.todayEntry.breathlessness)} /><StatusRow label="การนอน" status={data.status?.sleep} value={sleepLabel(data.todayEntry.sleep)} /><StatusRow label="อาการบวม" status={data.status?.edema} value={edemaLabel(data.todayEntry.edema)} /></section>
        </div>
        <section className="content-panel today-details"><div className="panel-heading"><h2>บันทึกของวันนี้</h2><Link href="/from" className="text-link">แก้ไขข้อมูล <Icon name="arrow" /></Link></div><div className="detail-strip"><span>ความดันโลหิต <strong>{data.todayEntry.systolic}/{data.todayEntry.diastolic} mmHg</strong></span><span>ชีพจร <strong>{data.todayEntry.pulse} ครั้ง/นาที</strong></span><span>ยาขับปัสสาวะ <strong>{[data.todayEntry.diuretic.morning && "เช้า", data.todayEntry.diuretic.noon && "กลางวัน", data.todayEntry.diuretic.evening && "เย็น"].filter(Boolean).join(" · ") || "ยังไม่ได้ทำเครื่องหมาย"}</strong></span></div>{data.todayEntry.notes && <p className="notes-text">{data.todayEntry.notes}</p>}</section>
      </>}
      <p className="clinical-note">ข้อมูลนี้ใช้ติดตามสุขภาพประจำวัน หากมีอาการฉุกเฉินหรืออาการแย่ลง โปรดติดต่อทีมดูแลหรือหน่วยบริการสุขภาพ</p>
    </>}
  </main></>;
}

function dateText(date: string) { return new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" }).format(new Date(`${date}T12:00:00+07:00`)); }
function overallGuidanceFor(status?: string) {
  if (status === "excellent") return { summary: "อาการอยู่ในเกณฑ์ดี ไม่พบสัญญาณบ่งชี้น้ำคั่งเพิ่มขึ้น", recommendations: ["ตรวจน้ำหนักและประเมินอาการทุกวัน", "รับประทานยาตามแพทย์สั่ง"] };
  if (status === "good") return { summary: "ตรวจพบความเปลี่ยนแปลงของน้ำหนักหรืออาการอาจมีภาวะน้ำคั่งเพิ่มขึ้น", recommendations: ["ติดตามน้ำหนักและอาการอย่างใกล้ชิด", "รับประทานยาตามแพทย์สั่ง", "หากอาการไม่ดีขึ้นภายใน 1-2 วัน ควรไปโรงพยาบาล"] };
  if (status === "danger") return { summary: "ตรวจพบความเปลี่ยนแปลงของน้ำหนักมากกว่า 2 กิโลกรัมภายใน 2 วัน มีภาวะน้ำคั่งในร่างกาย", recommendations: ["ควรไปพบแพทย์ด่วน"] };
  return null;
}
function StatusRow({ label, status, value }: { label: string; status?: string; value: string }) { return <div className="status-row"><span className="status-text"><strong>{label}</strong><small>{value}</small></span><span className={`status-badge badge-${status}`}>{statusLabels[status as keyof typeof statusLabels] || "—"}</span></div>; }
function WeightChart({ entries }: { entries: HealthEntry[] }) {
  const ordered = [...entries].reverse(); const width = 520; const height = 190; const pad = { left: 32, right: 18, top: 20, bottom: 34 };
  const values = ordered.map((x) => x.weight); const min = Math.min(...values) - 1; const max = Math.max(...values, min + 2) + 1;
  const points = ordered.map((entry, i) => ({ x: ordered.length === 1 ? width / 2 : pad.left + i * ((width - pad.left - pad.right) / (ordered.length - 1)), y: pad.top + (max - entry.weight) / (max - min) * (height - pad.top - pad.bottom), entry }));
  return <div className="chart-wrap"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`กราฟน้ำหนักย้อนหลัง ${ordered.map((x) => `${x.date} ${x.weight} กิโลกรัม`).join(", ")}`}><line x1={pad.left} y1={height - pad.bottom} x2={width - pad.right} y2={height - pad.bottom} className="chart-axis"/><line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} className="chart-axis"/>{points.length > 1 && <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} className="chart-line" fill="none"/>}{points.map((p) => <g key={p.entry.date}><circle cx={p.x} cy={p.y} r="6" className="chart-point"/><text x={p.x} y={p.y - 13} textAnchor="middle" className="chart-value">{p.entry.weight}</text><text x={p.x} y={height - 10} textAnchor="middle" className="chart-date">{shortDate(p.entry.date)}</text></g>)}</svg></div>;
}
function shortDate(date: string) { return new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" }).format(new Date(`${date}T12:00:00+07:00`)); }
function breathLabel(value: string) { return ({ normal: "ไม่เหนื่อยเวลาเดิน", fast_walk: "เหนื่อยเวลาเดินเร็ว", rest_or_faint: "เหนื่อยขณะพัก / หน้ามืด" } as Record<string, string>)[value]; }
function sleepLabel(value: string) { return ({ flat: "นอนราบได้", cough_or_breathless: "นอนแล้วไอหรือเหนื่อย", cannot_lie_flat: "นอนราบไม่ได้" } as Record<string, string>)[value]; }
function edemaLabel(value: string) { return ({ none: "ไม่บวม", ankle: "บวมที่ข้อเท้า", shin: "บวมที่หน้าแข้ง" } as Record<string, string>)[value]; }
