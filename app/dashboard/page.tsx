"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { beginLiffLogin, initLiff, isLocalDevelopment, liffToken } from "@/lib/liff-client";
import { PatientHeader } from "@/components/patient-header";
import { Icon } from "@/components/icon";
import { useLanguage } from "@/components/language";
import { statusLabels } from "@/lib/health";
import type { HealthEntry } from "@/lib/types";

type Snapshot = { today: string; todayEntry: HealthEntry | null; recent: HealthEntry[]; status: Record<string, string> | null };
export default function DashboardPage() {
  const { language, t } = useLanguage();
  const [data, setData] = useState<Snapshot | null>(null); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  useEffect(() => { if (isLocalDevelopment()) { setError("เปิดผ่าน LIFF เพื่อเข้าสู่ระบบ LINE"); return; } initLiff().then(async (liff) => {
    if (!liff.isLoggedIn()) { setError("กรุณาเข้าสู่ระบบ LINE เพื่อดูข้อมูล"); return; }
    const accessToken = liffToken(liff);
    const response = await fetch("/api/entries", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }); const result = await response.json();
    if (!response.ok) throw new Error(result.error); setData(result);
  }).catch((e) => setError(e.message)); }, []);
  async function login() { try { await beginLiffLogin(); } catch (e) { setError(e instanceof Error ? e.message : "เชื่อมต่อ LINE ไม่สำเร็จ"); } }
  useEffect(() => { setSaved(new URLSearchParams(window.location.search).has("saved")); }, []);
  const guidance = overallGuidanceFor(data?.status?.overall, language);
  return <><PatientHeader current="dashboard" /><main className="patient-main dashboard-main">
    {saved && <div className="success-banner"><Icon name="check" />{t("บันทึกข้อมูลเรียบร้อยแล้ว")}</div>}
    {!data ? <div className="loading-box">{error ? <><p>{t(error)}</p><button className="primary-button" onClick={login}>{t("เข้าสู่ระบบด้วย LINE")}</button></> : t("กำลังโหลดข้อมูลสุขภาพ…")}</div> : <>
      <div className="dash-heading"><div className="dash-intro"><span className="section-icon calendar-art"><Icon name="calendar" size={58} /></span><div><p className="date-line">{dateText(data.today, language)}</p><h1>{t("สุขภาพของฉัน")}</h1><p className="muted">{t("บันทึกวันนี้ ช่วยให้เห็นการเปลี่ยนแปลงของร่างกาย")}</p></div></div><Link className="primary-button" href="/from">{t(data.todayEntry ? "แก้ไขบันทึกวันนี้" : "บันทึกสุขภาพวันนี้")}<Icon name="arrow" /></Link></div>
      {!data.todayEntry ? <section className="empty-state"><span className="section-icon calendar-art"><Icon name="calendar" size={58} /></span><h2>{t("วันนี้ยังไม่ได้บันทึกสุขภาพ")}</h2><p>{t("บันทึกข้อมูลวันนี้เพื่อดูแนวโน้มและสถานะสุขภาพของคุณ")}</p><Link href="/from" className="primary-button">{t("เริ่มบันทึกวันนี้")}<Icon name="arrow" /></Link></section> : <>
        <section className={`overall-panel status-${data.status?.overall}`}><div><p className="panel-label">{t("สถานะสุขภาพวันนี้")}</p><h2>{t(statusLabels[data.status?.overall as keyof typeof statusLabels])}</h2><p>{guidance?.summary ?? t("สรุปจากข้อมูลที่คุณบันทึกวันนี้")}</p>{guidance && <div className="overall-guidance"><strong>{t("คำแนะนำ")}</strong><ul>{guidance.recommendations.map((item) => <li key={item}>{item}</li>)}</ul></div>}</div><span className="overall-icon"><Icon name={data.status?.overall === "good" ? "heart" : "activity"} size={32} /></span></section>
        <div className="dashboard-grid"><section className="content-panel chart-panel"><div className="panel-heading"><div><h2>{t("แนวโน้มน้ำหนัก")}</h2><p className="muted">{t("บันทึก 3 ครั้งล่าสุด · กิโลกรัม")}</p></div><span className="mini-label">{data.todayEntry.weight.toFixed(1)} {t("กิโลกรัม")}</span></div><WeightChart entries={data.recent} language={language} /></section>
          <section className="content-panel status-list"><h2>{t("สรุปอาการวันนี้")}</h2><StatusRow label={t("น้ำหนัก")} status={data.status?.weight} value={`${data.todayEntry.weight.toFixed(1)} ${t("กิโลกรัม")}`} /><StatusRow label={t("ความเหนื่อย")} status={data.status?.breathlessness} value={t(breathLabel(data.todayEntry.breathlessness))} /><StatusRow label={t("การนอน")} status={data.status?.sleep} value={t(sleepLabel(data.todayEntry.sleep))} /><StatusRow label={t("อาการบวม")} status={data.status?.edema} value={t(edemaLabel(data.todayEntry.edema))} /></section>
        </div>
        <section className="content-panel today-details"><div className="panel-heading"><h2>{t("บันทึกของวันนี้")}</h2><Link href="/from" className="text-link">{t("แก้ไขข้อมูล")} <Icon name="arrow" /></Link></div><div className="detail-strip"><span>{t("ความดันโลหิต")} <strong>{data.todayEntry.systolic}/{data.todayEntry.diastolic} mmHg</strong></span><span>{t("ชีพจร")} <strong>{data.todayEntry.pulse} {t("ครั้ง/นาที")}</strong></span><span>{t("ยาขับปัสสาวะ")} <strong>{[data.todayEntry.diuretic.morning && t("เช้า"), data.todayEntry.diuretic.noon && t("กลางวัน"), data.todayEntry.diuretic.evening && t("เย็น"), data.todayEntry.diuretic.bedtime && t("ก่อนนอน")].filter(Boolean).join(" · ") || t("ยังไม่ได้ทำเครื่องหมาย")}</strong></span></div>{data.todayEntry.notes && <p className="notes-text">{data.todayEntry.notes}</p>}</section>
      </>}
      <p className="clinical-note">{t("ข้อมูลนี้ใช้ติดตามสุขภาพประจำวัน หากมีอาการฉุกเฉินหรืออาการแย่ลง โปรดติดต่อทีมดูแลหรือหน่วยบริการสุขภาพ")}</p>
    </>}
  </main></>;
}

function dateText(date: string, language: "th" | "en") { return new Intl.DateTimeFormat(language === "en" ? "en-US" : "th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" }).format(new Date(`${date}T12:00:00+07:00`)); }
function overallGuidanceFor(status?: string, language: "th" | "en" = "th") {
  if (status === "good") return language === "en" ? { summary: "Your symptoms are stable, with no signs of increased fluid retention.", recommendations: ["Check your weight and symptoms every day.", "Take your medicines as prescribed."] } : { summary: "อาการอยู่ในเกณฑ์ดี ไม่พบสัญญาณบ่งชี้น้ำคั่งเพิ่มขึ้น", recommendations: ["ตรวจน้ำหนักและประเมินอาการทุกวัน", "รับประทานยาตามแพทย์สั่ง"] };
  if (status === "caution") return language === "en" ? { summary: "Changes in weight or symptoms may indicate increased fluid retention.", recommendations: ["Monitor your weight and symptoms closely.", "Take your medicines as prescribed.", "If symptoms do not improve within 1–2 days, contact your hospital."] } : { summary: "ตรวจพบความเปลี่ยนแปลงของน้ำหนักหรืออาการ อาจมีภาวะน้ำคั่งเพิ่มขึ้น", recommendations: ["ติดตามน้ำหนักและอาการอย่างใกล้ชิด", "รับประทานยาตามแพทย์สั่ง", "หากอาการไม่ดีขึ้นภายใน 1-2 วัน ควรไปโรงพยาบาล"] };
  if (status === "danger") return language === "en" ? { summary: "Today's weight or symptoms show warning signs.", recommendations: ["Seek medical care urgently."] } : { summary: "ตรวจพบสัญญาณอันตรายจากน้ำหนักหรืออาการที่บันทึกวันนี้", recommendations: ["ควรไปพบแพทย์ด่วน"] };
  return null;
}
function StatusRow({ label, status, value }: { label: string; status?: string; value: string }) { const { t } = useLanguage(); return <div className="status-row"><span className="status-text"><strong>{label}</strong><small>{value}</small></span><span className={`status-badge badge-${status}`}>{t(statusLabels[status as keyof typeof statusLabels] || "—")}</span></div>; }
function WeightChart({ entries, language }: { entries: HealthEntry[]; language: "th" | "en" }) {
  const ordered = [...entries].reverse(); const width = 520; const height = 190; const pad = { left: 32, right: 18, top: 20, bottom: 34 };
  const values = ordered.map((x) => x.weight); const min = Math.min(...values) - 1; const max = Math.max(...values, min + 2) + 1;
  const points = ordered.map((entry, i) => ({ x: ordered.length === 1 ? width / 2 : pad.left + i * ((width - pad.left - pad.right) / (ordered.length - 1)), y: pad.top + (max - entry.weight) / (max - min) * (height - pad.top - pad.bottom), entry }));
  return <div className="chart-wrap"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${language === "en" ? "Weight history" : "กราฟน้ำหนักย้อนหลัง"} ${ordered.map((x) => `${x.date} ${x.weight} ${language === "en" ? "kilograms" : "กิโลกรัม"}`).join(", ")}`}><line x1={pad.left} y1={height - pad.bottom} x2={width - pad.right} y2={height - pad.bottom} className="chart-axis"/><line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} className="chart-axis"/>{points.length > 1 && <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} className="chart-line" fill="none"/>}{points.map((p) => <g key={p.entry.date}><circle cx={p.x} cy={p.y} r="6" className="chart-point"/><text x={p.x} y={p.y - 13} textAnchor="middle" className="chart-value">{p.entry.weight}</text><text x={p.x} y={height - 10} textAnchor="middle" className="chart-date">{shortDate(p.entry.date, language)}</text></g>)}</svg></div>;
}
function shortDate(date: string, language: "th" | "en") { return new Intl.DateTimeFormat(language === "en" ? "en-US" : "th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" }).format(new Date(`${date}T12:00:00+07:00`)); }
function breathLabel(value: string) { return ({ normal: "ไม่เหนื่อยเวลาเดิน", fast_walk: "เหนื่อยเวลาเดินเร็ว", rest_or_faint: "เหนื่อยขณะพัก / หน้ามืด" } as Record<string, string>)[value]; }
function sleepLabel(value: string) { return ({ flat: "นอนราบได้", cough_or_breathless: "นอนแล้วไอหรือเหนื่อย (เหนื่อยต้องลุกมานั่ง)", cannot_lie_flat: "นอนราบไม่ได้เลย" } as Record<string, string>)[value]; }
function edemaLabel(value: string) { return ({ none: "ไม่บวม", ankle: "บวมที่ข้อเท้า", shin: "บวมที่หน้าแข้ง" } as Record<string, string>)[value]; }
