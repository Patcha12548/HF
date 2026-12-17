"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { beginLiffLogin, initLiff, isLocalDevelopment, liffToken } from "@/lib/liff-client";
import { PatientHeader } from "@/components/patient-header";
import { Icon } from "@/components/icon";
import { useLanguage } from "@/components/language";
import { breathOptions, edemaOptions, sleepOptions } from "@/lib/health";
import type { HealthEntryInput, HealthStatus } from "@/lib/types";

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
  const { language, t } = useLanguage();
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
    event.preventDefault(); if (!loaded?.token) return; setError("");
    const form = new FormData(event.currentTarget);
    const edema = form.get("edema"); const breathlessness = form.get("breathlessness"); const sleep = form.get("sleep");
    if (typeof edema !== "string" || typeof breathlessness !== "string" || typeof sleep !== "string") { setError("กรุณาเลือกอาการบวม ความเหนื่อย และการนอนให้ครบ"); return; }
    setBusy(true);
    const entry: HealthEntryInput = { weight: Number(form.get("weight")), edema: edema as HealthEntryInput["edema"], breathlessness: breathlessness as HealthEntryInput["breathlessness"], sleep: sleep as HealthEntryInput["sleep"], systolic: Number(form.get("systolic")), diastolic: Number(form.get("diastolic")), pulse: Number(form.get("pulse")), diuretic: { morning: form.has("morning"), noon: form.has("noon"), evening: form.has("evening"), bedtime: form.has("bedtime") }, notes: String(form.get("notes") ?? "").trim() };
    try { const response = await fetch("/api/entries", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${loaded.token}` }, body: JSON.stringify({ entry }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); router.push("/dashboard?saved=1"); }
    catch (e) { setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ"); setBusy(false); }
  }
  const currentDate = loaded?.today ? new Date(`${loaded.today}T12:00:00+07:00`) : null;
  const dateLabel = currentDate ? new Intl.DateTimeFormat(language === "en" ? "en-US" : "th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" }).format(currentDate) : "";
  const weekdayKey = currentDate ? new Intl.DateTimeFormat("th-TH", { weekday: "long", timeZone: "Asia/Bangkok" }).format(currentDate) : "";
  const weekdayLabel = currentDate ? new Intl.DateTimeFormat(language === "en" ? "en-US" : "th-TH", { weekday: "long", timeZone: "Asia/Bangkok" }).format(currentDate) : "";
  return <><PatientHeader current="form" /><main className="patient-main narrow"><div className="page-title"><span className="section-icon calendar-art"><Icon name="calendar" size={58} /></span><div><div className="weekday-date-row">{weekdayLabel && <span className={`weekday-badge ${weekdayColorClass[weekdayKey] ?? ""}`}>{weekdayLabel}</span>}<p className="date-line">{dateLabel || t("บันทึกประจำวัน")}</p></div><h1>{t("บันทึกวันนี้")}</h1></div></div>
    {!loaded ? <div className="loading-box">{t("กำลังโหลดแบบบันทึก…")}</div> : !loaded.token ? <div className="form-panel"><h2>{t(loaded.error || "เข้าสู่ระบบ LINE เพื่อบันทึกสุขภาพ")}</h2><button className="primary-button" onClick={login}>{t("เข้าสู่ระบบด้วย LINE")}</button></div> : <form className="form-panel entry-form" onSubmit={submit}>
      <section className="form-section"><h2><span className="step-number">1</span>{t("ข้อมูลร่างกาย")}</h2><div className="field-grid three"><label className="field-label">{t("น้ำหนัก")}<span className="measurement-row"><input name="weight" type="number" inputMode="decimal" step="0.1" min="20" max="300" required defaultValue={loaded.entry?.weight} placeholder={t("เช่น 65.5")} /><span className="measurement-unit">{t("กิโลกรัม")}</span></span></label><div className="field-label pressure-group"><span>{t("ความดันโลหิต")}</span><div className="measurement-row pressure-row" role="group" aria-label={t("ความดันโลหิต")}><input name="systolic" type="number" inputMode="numeric" min="50" max="280" required defaultValue={loaded.entry?.systolic} placeholder={t("ตัวบน")} aria-label={t("ความดันโลหิตตัวบน")} /><span aria-hidden="true">/</span><input name="diastolic" type="number" inputMode="numeric" min="30" max="180" required defaultValue={loaded.entry?.diastolic} placeholder={t("ตัวล่าง")} aria-label={t("ความดันโลหิตตัวล่าง")} /><span className="measurement-unit">mmHg</span></div></div><label className="field-label">{t("ชีพจร")}<span className="measurement-row"><input name="pulse" type="number" inputMode="numeric" min="25" max="240" required defaultValue={loaded.entry?.pulse} placeholder={t("เช่น 72")} /><span className="measurement-unit">{t("ครั้ง/นาที")}</span></span></label></div></section>
      <RadioSection name="edema" title="วันนี้มีอาการบวมหรือไม่" options={edemaOptions} selected={loaded.entry?.edema ?? null} />
      <RadioSection name="breathlessness" title="วันนี้รู้สึกเหนื่อยแค่ไหน" options={breathOptions} selected={loaded.entry?.breathlessness ?? null} />
      <RadioSection name="sleep" title="เมื่อคืนคุณนอนอย่างไร" options={sleepOptions} selected={loaded.entry?.sleep ?? null} />
      <section className="form-section"><h2><span className="step-number">5</span>{t("ยาขับปัสสาวะ")}</h2><p className="muted">{t("แตะเวลาที่รับประทานยาแล้ว")}</p><div className="check-row">{[["morning", "มื้อเช้า"], ["noon", "มื้อกลางวัน"], ["evening", "มื้อเย็น"], ["bedtime", "ก่อนนอน"]].map(([key, label]) => <label className="check-choice" key={key}><input type="checkbox" name={key} defaultChecked={loaded.entry?.diuretic?.[key as keyof HealthEntryInput["diuretic"]] || false} /><span className="check-box"><Icon name="check" /></span>{t(label)}</label>)}</div></section>
      <section className="form-section"><h2><span className="step-number">6</span>{t("กิจกรรมและอาการอื่น ๆ")}</h2><label className="sr-only" htmlFor="notes">{t("กิจกรรมและอาการอื่น ๆ")}</label><textarea name="notes" id="notes" rows={4} maxLength={2000} defaultValue={loaded.entry?.notes} placeholder={t("วันนี้ทำกิจกรรมอะไร หรือมีอาการอื่นที่อยากบอกทีมดูแลไหม")} /></section>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="submit-row"><p>{t("บันทึกได้วันละ 1 ครั้ง")}<br /><small>{t("แก้ไขข้อมูลวันนี้ได้ตลอดทั้งวัน")}</small></p><button className="primary-button" disabled={busy}>{t(busy ? "กำลังบันทึก…" : loaded.entry ? "บันทึกการแก้ไข" : "บันทึกสุขภาพ")}<Icon name="arrow" /></button></div>
    </form>}
  </main></>;
}

function RadioSection({ name, title, options, selected }: { name: "edema" | "breathlessness" | "sleep"; title: string; options: { value: string; label: string; status: HealthStatus }[]; selected: string | null }) {
  const { t } = useLanguage();
  const [selectedValue, setSelectedValue] = useState<string | null>(selected);
  return <fieldset className="form-section radio-section"><legend><span className="step-number">{name === "edema" ? "2" : name === "breathlessness" ? "3" : "4"}</span><HealthIllustration type={name} />{t(title)}</legend><div className="radio-list">{options.map((option) => <label className={`radio-choice status-${option.status}`} key={option.value}><input type="radio" name={name} value={option.value} required checked={option.value === selectedValue} onClick={(event) => { if (selectedValue === option.value) { event.preventDefault(); setSelectedValue(null); } }} onChange={() => setSelectedValue(option.value)} /><span className="radio-dot" /><OptionIllustration type={name} value={option.value} /><span className="radio-label">{t(option.label)}</span></label>)}</div></fieldset>;
}

function OptionIllustration({ type, value }: { type: "edema" | "breathlessness" | "sleep"; value: string }) {
  const status = value === "none" || value === "normal" || value === "flat" ? "good" : value === "ankle" || value === "fast_walk" || value === "cough_or_breathless" ? "caution" : "danger";
  if (type === "edema") {
    const image = value === "none" ? "edema-good.jpg" : value === "ankle" ? "edema-ankle.jpg" : "edema-shin.jpg";
    return <span className={`option-illustration illustration-${status} has-photo`} aria-hidden="true"><Image src={`/images/${image}`} width={76} height={57} sizes="76px" alt="" /></span>;
  }
  return <span className={`option-illustration illustration-${status}`} aria-hidden="true"><svg viewBox="0 0 72 64" fill="none">
    {type === "breathlessness" ? <>
      {status === "good" ? <><path d="M8 20h11m-8-6 6 6-6 6" stroke="#65a78a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="39" cy="15" r="6" fill="#e5b883"/><path d="M38 22c-5 4-7 10-6 17l-6 11m12-26 8 9 8 1m-19 5 8 6 2 9m-9-14-9-2" stroke="#47766d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="m42 27 5 5" stroke="#d48c6a" strokeWidth="4" strokeLinecap="round"/></> : status === "caution" ? <><path d="M7 17h10m-8-5 5 5-5 5m43-6h8" stroke="#dba435" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="35" cy="14" r="6" fill="#e5b883"/><path d="M34 21c-5 5-7 11-5 18l-5 10m11-27 9 10 10 2m-21 5 9 6 2 8m-10-14-9-1" stroke="#526b65" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="M27 26c3-2 7-2 10 0" stroke="#ce5e58" strokeWidth="2.5" strokeLinecap="round"/></> : <><path d="M16 12l3 4-3 4m36-8 3 4-3 4" stroke="#cc5550" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><path d="M19 49c1-8 7-13 16-13 8 0 13 3 16 8v7H19" fill="#fff" stroke="#526b65" strokeWidth="2.4" strokeLinejoin="round"/><circle cx="35" cy="18" r="6" fill="#e5b883"/><path d="M35 25v10m-6-4 6 4 6-4" stroke="#526b65" strokeWidth="4" strokeLinecap="round"/><path d="m48 11 1.5 3.5L53 16l-3.5 1.5L48 21l-1.5-3.5L43 16l3.5-1.5L48 11Z" fill="#e5b34a"/></>}
    </> : <>
      <path d="M9 42h54v8H9z" fill="#e9eff1" stroke="#607b7b" strokeWidth="2.3" strokeLinejoin="round"/><path d="M13 42V28h13c5 0 8 3 8 8v6" fill="#fff" stroke="#607b7b" strokeWidth="2.3" strokeLinejoin="round"/><path d="M14 50v5m45-5v5" stroke="#607b7b" strokeWidth="2.3" strokeLinecap="round"/>
      {status === "good" ? <><circle cx="28" cy="29" r="5" fill="#e5b883"/><path d="M31 34c6 0 12 2 16 6H33l-7-5" fill="#739a8c" stroke="#526b65" strokeWidth="2" strokeLinejoin="round"/><path d="M50 16a8 8 0 1 0 8 11 8 8 0 0 1-8-11Z" fill="#edc85c"/></> : status === "caution" ? <><circle cx="28" cy="28" r="5" fill="#e5b883"/><path d="M31 33c5 1 9 4 11 9H32l-7-6" fill="#739a8c" stroke="#526b65" strokeWidth="2" strokeLinejoin="round"/><path d="M49 18c-3-3-8-2-8 2v18" stroke="#d39a33" strokeWidth="2.5" strokeLinecap="round"/><path d="M47 16h7" stroke="#d39a33" strokeWidth="2.5" strokeLinecap="round"/></> : <><circle cx="29" cy="26" r="5" fill="#e5b883"/><path d="M32 31c5 0 9 2 11 5m-12 1 10 7" stroke="#526b65" strokeWidth="4" strokeLinecap="round"/><path d="M49 15h7v29" stroke="#cc5550" strokeWidth="2.5" strokeLinecap="round"/><path d="m45 22 3-3m-3 8 3-3" stroke="#cc5550" strokeWidth="2" strokeLinecap="round"/></>}
    </>}
  </svg></span>;
}

function HealthIllustration({ type }: { type: "edema" | "breathlessness" | "sleep" }) {
  return <span className={`health-illustration illustration-${type}`} aria-hidden="true"><svg viewBox="0 0 48 48" fill="none">
    {type === "edema" ? <><circle cx="24" cy="24" r="23" fill="#e7f3ee"/><path d="M20 6v13c0 5-2 8-7 12-3 2-2 6 2 6h18c4 0 5-3 2-6-3-3-5-7-5-12V6" fill="#fff" stroke="#287365" strokeWidth="2.5" strokeLinejoin="round"/><path d="M15 29c5 2 12 2 17 0" stroke="#e99a62" strokeWidth="2.5" strokeLinecap="round"/><circle cx="34" cy="28" r="3" fill="#ef9a91"/></> : type === "breathlessness" ? <><circle cx="24" cy="24" r="23" fill="#fff0ed"/><path d="M22 10v11m4-11v11" stroke="#315a68" strokeWidth="3" strokeLinecap="round"/><path d="M22 20c-3-5-7-6-10-2-3 4-5 12-4 17 1 4 4 5 7 4 5-2 8-8 7-13m4-6c3-5 7-6 10-2 3 4 5 12 4 17-1 4-4 5-7 4-5-2-8-8-7-13" fill="#f08f88" stroke="#315a68" strokeWidth="2.2" strokeLinejoin="round"/><path d="M21 25h3l2-4 3 8 2-4h3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></> : <><circle cx="24" cy="24" r="23" fill="#ecebff"/><path d="M31 8a10 10 0 1 0 9 14 9 9 0 0 1-9-14Z" fill="#f2bf5b"/><rect x="8" y="31" width="31" height="7" rx="2" fill="#fff" stroke="#53628f" strokeWidth="2.2"/><path d="M11 31v-7h10a4 4 0 0 1 4 4v3m-14 7v3m27-3v3" stroke="#53628f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 27h7" stroke="#e99a62" strokeWidth="2.2" strokeLinecap="round"/></>}
  </svg></span>;
}
