"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { beginLiffLogin, initLiff, isLocalDevelopment, liffToken } from "@/lib/liff-client";
import { PatientHeader } from "@/components/patient-header";
import { Icon } from "@/components/icon";
import { breathOptions, edemaOptions, sleepOptions } from "@/lib/health";
import type { HealthEntryInput } from "@/lib/types";

type Loaded = { token: string; today: string; entry: (HealthEntryInput & { date: string }) | null; error?: string };

const weekdayColorClass: Record<string, string> = {
  "วันจันทร์": "weekday-monday",
  "วันอังคาร": "weekday-tuesday",
  "วันพุธ": "weekday-wednesday",
  "วันพฤหัสบดี": "weekday-thursday",
  "วันศุกร์": "weekday-friday",
  "วันเสาร์": "weekday-saturday",
  "วันอาทิตย์": "weekday-sunday",
};

export default function EntryPage() {
  const router = useRouter(); const [loaded, setLoaded] = useState<Loaded | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  useEffect(() => { if (isLocalDevelopment()) { setLoaded({ token: "", today: "", entry: null }); return; } initLiff().then(async (liff) => {
    if (!liff.isLoggedIn()) { setLoaded({ token: "", today: "", entry: null }); return; }
    const token = liffToken(liff);
    const response = await fetch("/api/entries", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }); const data = await response.json();
    if (!response.ok) { if (data.error?.includes("ลงทะเบียน")) router.replace("/register"); else throw new Error(data.error); return; }
    setLoaded({ token, today: data.today, entry: data.todayEntry });
  }).catch((e) => setLoaded({ token: "", today: "", entry: null, error: e.message })); }, [router]);
  async function login() { try { await beginLiffLogin(); } catch (e) { setError(e instanceof Error ? e.message : "เชื่อมต่อ LINE ไม่สำเร็จ"); } }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!loaded?.token) return; setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const entry: HealthEntryInput = { weight: Number(form.get("weight")), edema: form.get("edema") as HealthEntryInput["edema"], breathlessness: form.get("breathlessness") as HealthEntryInput["breathlessness"], sleep: form.get("sleep") as HealthEntryInput["sleep"], systolic: Number(form.get("systolic")), diastolic: Number(form.get("diastolic")), pulse: Number(form.get("pulse")), diuretic: { morning: form.has("morning"), noon: form.has("noon"), evening: form.has("evening") }, notes: String(form.get("notes") ?? "").trim() };
    try { const response = await fetch("/api/entries", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${loaded.token}` }, body: JSON.stringify({ entry }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); router.push("/dashboard?saved=1"); }
    catch (e) { setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ"); setBusy(false); }
  }
  const currentDate = loaded?.today ? new Date(`${loaded.today}T12:00:00+07:00`) : null;
  const dateLabel = currentDate ? new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" }).format(currentDate) : "";
  const weekdayLabel = currentDate ? new Intl.DateTimeFormat("th-TH", { weekday: "long", timeZone: "Asia/Bangkok" }).format(currentDate) : "";
  return <><PatientHeader current="form" /><main className="patient-main narrow"><div className="page-title"><span className="section-icon"><Icon name="calendar" /></span><div><div className="weekday-date-row">{weekdayLabel && <span className={`weekday-badge ${weekdayColorClass[weekdayLabel] ?? ""}`}>{weekdayLabel}</span>}<p className="date-line">{dateLabel || "บันทึกประจำวัน"}</p></div><h1>{loaded?.entry ? "แก้ไขบันทึกวันนี้" : "บันทึกสุขภาพวันนี้"}</h1></div></div>
    {!loaded ? <div className="loading-box">กำลังโหลดแบบบันทึก…</div> : !loaded.token ? <div className="form-panel"><h2>{loaded.error || "เข้าสู่ระบบ LINE เพื่อบันทึกสุขภาพ"}</h2><button className="primary-button" onClick={login}>เข้าสู่ระบบด้วย LINE</button></div> : <form className="form-panel entry-form" onSubmit={submit}>
      <section className="form-section"><h2><span className="step-number">1</span>ข้อมูลร่างกาย</h2><div className="field-grid three"><label className="field-label">น้ำหนัก<span className="measurement-row"><input name="weight" type="number" inputMode="decimal" step="0.1" min="20" max="300" required defaultValue={loaded.entry?.weight} placeholder="เช่น 65.5" /><span className="measurement-unit">กิโลกรัม</span></span></label><div className="field-label pressure-group"><span>ความดันโลหิต</span><div className="measurement-row pressure-row" role="group" aria-label="ความดันโลหิต"><input name="systolic" type="number" inputMode="numeric" min="50" max="280" required defaultValue={loaded.entry?.systolic} placeholder="ตัวบน" aria-label="ความดันโลหิตตัวบน" /><span aria-hidden="true">/</span><input name="diastolic" type="number" inputMode="numeric" min="30" max="180" required defaultValue={loaded.entry?.diastolic} placeholder="ตัวล่าง" aria-label="ความดันโลหิตตัวล่าง" /><span className="measurement-unit">mmHg</span></div></div><label className="field-label">ชีพจร<span className="measurement-row"><input name="pulse" type="number" inputMode="numeric" min="25" max="240" required defaultValue={loaded.entry?.pulse} placeholder="เช่น 72" /><span className="measurement-unit">ครั้ง/นาที</span></span></label></div></section>
      <RadioSection name="edema" title="วันนี้มีอาการบวมหรือไม่" options={edemaOptions} selected={loaded.entry?.edema || "none"} />
      <RadioSection name="breathlessness" title="วันนี้รู้สึกเหนื่อยแค่ไหน" options={breathOptions} selected={loaded.entry?.breathlessness || "normal"} />
      <RadioSection name="sleep" title="เมื่อคืนคุณนอนอย่างไร" options={sleepOptions} selected={loaded.entry?.sleep || "flat"} />
      <section className="form-section"><h2><span className="step-number">5</span>ยาขับปัสสาวะ</h2><p className="muted">แตะเวลาที่รับประทานยาแล้ว</p><div className="check-row">{[["morning", "มื้อเช้า"], ["noon", "มื้อกลางวัน"], ["evening", "มื้อเย็น"]].map(([key, label]) => <label className="check-choice" key={key}><input type="checkbox" name={key} defaultChecked={loaded.entry?.diuretic?.[key as keyof HealthEntryInput["diuretic"]] || false} /><span className="check-box"><Icon name="check" /></span>{label}</label>)}</div></section>
      <section className="form-section"><h2><span className="step-number">6</span>กิจกรรมและอาการอื่น ๆ</h2><label className="sr-only" htmlFor="notes">กิจกรรมและอาการอื่น ๆ</label><textarea name="notes" id="notes" rows={4} maxLength={2000} defaultValue={loaded.entry?.notes} placeholder="วันนี้ทำกิจกรรมอะไร หรือมีอาการอื่นที่อยากบอกทีมดูแลไหม" /></section>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="submit-row"><p>บันทึกได้วันละ 1 ครั้ง<br /><small>แก้ไขข้อมูลวันนี้ได้ตลอดทั้งวัน</small></p><button className="primary-button" disabled={busy}>{busy ? "กำลังบันทึก…" : loaded.entry ? "บันทึกการแก้ไข" : "บันทึกสุขภาพ"}<Icon name="arrow" /></button></div>
    </form>}
  </main></>;
}

function RadioSection({ name, title, options, selected }: { name: string; title: string; options: { value: string; label: string }[]; selected: string }) {
  return <fieldset className="form-section radio-section"><legend><span className="step-number">{name === "edema" ? "2" : name === "breathlessness" ? "3" : "4"}</span>{title}</legend><div className="radio-list">{options.map((option) => <label className="radio-choice" key={option.value}><input type="radio" name={name} value={option.value} required defaultChecked={option.value === selected} /><span className="radio-dot" />{option.label}</label>)}</div></fieldset>;
}
