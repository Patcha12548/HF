"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { beginLiffLogin, initLiff, isLocalDevelopment, liffToken } from "@/lib/liff-client";
import { PatientHeader } from "@/components/patient-header";
import { Icon } from "@/components/icon";
import { useLanguage } from "@/components/language";

export default function RegisterPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [token, setToken] = useState(""); const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [registered, setRegistered] = useState(false); const [saved, setSaved] = useState(false);
  const [patient, setPatient] = useState<{ firstName: string; lastName: string; phone: string; sex: "male" | "female" | null; age: number | null } | null>(null);
  const [diureticName, setDiureticName] = useState(""); const [diureticDoseMg, setDiureticDoseMg] = useState("");
  const [diureticTimes, setDiureticTimes] = useState<string[]>([]);
  useEffect(() => { if (isLocalDevelopment()) { setLoading(false); return; } initLiff().then(async (liff) => {
    if (!liff.isLoggedIn()) { setLoading(false); return; }
    const accessToken = liffToken(liff); setToken(accessToken);
    const response = await fetch("/api/line/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessToken }) });
    const data = await response.json();
    setRegistered(data.registered); setPatient(data.patient); setDiureticName(data.patient?.diureticMedication?.name ?? ""); setDiureticDoseMg(data.patient?.diureticMedication?.doseMg ? String(data.patient.diureticMedication.doseMg) : ""); setDiureticTimes(data.patient?.diureticMedication?.times ? Object.entries(data.patient.diureticMedication.times).filter(([, checked]) => checked).map(([time]) => time) : []); setLoading(false);
  }).catch((e) => { setError(e.message); setLoading(false); }); }, [router]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaving(true);
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessToken: token, firstName: form.get("firstName"), lastName: form.get("lastName"), phone: form.get("phone"), sex: form.get("sex"), age: Number(form.get("age")), diureticName: form.get("diureticName"), diureticDoseMg: form.get("diureticDoseMg") ? Number(form.get("diureticDoseMg")) : null, diureticTimes: { morning: form.has("diureticMorning"), noon: form.has("diureticNoon"), evening: form.has("diureticEvening"), bedtime: form.has("diureticBedtime") } }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      if (registered) { setSaved(true); setSaving(false); }
      else router.replace("/from");
    } catch (e) { setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ"); setSaving(false); }
  }
  async function login() { try { await beginLiffLogin(); } catch (e) { setError(e instanceof Error ? e.message : "เชื่อมต่อ LINE ไม่สำเร็จ"); } }
  return <><PatientHeader current="register" /><main className="patient-main narrow"><div className="page-title"><span className="section-icon"><Icon name="user" /></span><div><h1>{t(registered ? "ข้อมูลส่วนตัว" : "ลงทะเบียนผู้ป่วย")}</h1><p className="muted">{t(registered ? "แก้ไขข้อมูลที่ใช้สำหรับการติดตามสุขภาพของคุณ" : "กรอกข้อมูลของคุณเพื่อเริ่มบันทึกสุขภาพประจำวัน")}</p></div></div>
    {loading ? <div className="loading-box">{t("กำลังตรวจสอบบัญชี LINE…")}</div> : !token ? <section className="form-panel"><h2>{t("เข้าสู่ระบบ LINE ก่อน")}</h2><button className="primary-button" onClick={login}>{t("เข้าสู่ระบบด้วย LINE")}</button>{error && <p className="error-text">{t(error)}</p>}</section> : <form className="form-panel" onSubmit={submit}>
      <label className="field-label">{t("ชื่อ")}<input name="firstName" autoComplete="given-name" required maxLength={100} placeholder={t("เช่น สมใจ")} defaultValue={patient?.firstName || ""} /></label>
      <label className="field-label">{t("นามสกุล")}<input name="lastName" autoComplete="family-name" required maxLength={100} placeholder={t("นามสกุลของคุณ")} defaultValue={patient?.lastName || ""} /></label>
      <label className="field-label">{t("เบอร์โทรศัพท์")}<input name="phone" type="tel" inputMode="numeric" autoComplete="tel" required pattern="0[968][0-9]{8}" minLength={10} maxLength={10} placeholder="09XXXXXXXX" defaultValue={patient?.phone || ""} /></label>
      <fieldset className="register-sex"><legend>{t("เพศ")}</legend><div className="radio-list"><label className="radio-choice"><input type="radio" name="sex" value="male" required defaultChecked={patient?.sex === "male"} /><span className="radio-dot" />{t("ชาย")}</label><label className="radio-choice"><input type="radio" name="sex" value="female" required defaultChecked={patient?.sex === "female"} /><span className="radio-dot" />{t("หญิง")}</label></div></fieldset>
      <label className="field-label">{t("อายุ")} <small>{t("ปี")}</small><input name="age" type="number" inputMode="numeric" min="1" max="120" step="1" required placeholder={t("กรอกอายุ 1–120 ปี")} defaultValue={patient?.age || ""} /></label>
      <fieldset className="register-medication"><legend>{t("ยาขับปัสสาวะ")}</legend><label className="field-label" htmlFor="diureticName">{t("ยาที่รับประทาน")}</label><select id="diureticName" name="diureticName" value={diureticName} onChange={(event) => { setDiureticName(event.target.value); if (!event.target.value) { setDiureticDoseMg(""); setDiureticTimes([]); } }}><option value="">{t("ไม่ได้รับประทาน Furosemide")}</option><option value="Furosemide">Furosemide</option></select>{diureticName === "Furosemide" && <><label className="field-label medication-dose" htmlFor="diureticDoseMg">{t("ขนาดยา")}<span className="measurement-row"><input id="diureticDoseMg" name="diureticDoseMg" type="number" inputMode="numeric" min="1" max="200" step="1" required value={diureticDoseMg} onChange={(event) => setDiureticDoseMg(event.target.value)} placeholder="1–200" /><span className="measurement-unit">mg</span></span></label><fieldset className="medication-time-field"><legend>{t("ช่วงเวลารับประทาน")} <small>{t("เลือกได้มากกว่า 1 ช่วง")}</small></legend><div className="medication-time-grid">{[{ name: "diureticMorning", key: "morning", label: "เช้า" }, { name: "diureticNoon", key: "noon", label: "กลางวัน" }, { name: "diureticEvening", key: "evening", label: "เย็น" }, { name: "diureticBedtime", key: "bedtime", label: "ก่อนนอน" }].map((time) => <label className="check-choice" key={time.key}><input type="checkbox" name={time.name} checked={diureticTimes.includes(time.key)} onChange={(event) => setDiureticTimes((current) => event.target.checked ? [...current, time.key] : current.filter((item) => item !== time.key))} /><span className="check-box"><Icon name="check" /></span>{t(time.label)}</label>)}</div></fieldset></>}</fieldset>
      {saved && <p className="success-banner"><Icon name="check" />{t("บันทึกข้อมูลส่วนตัวแล้ว")}</p>}
      {error && <p className="error-text" role="alert">{t(error)}</p>}
      <button className="primary-button" disabled={saving}>{t(saving ? "กำลังบันทึก…" : registered ? "บันทึกข้อมูลส่วนตัว" : "บันทึกข้อมูลและไปต่อ")}<Icon name="arrow" /></button>
      <p className="form-footnote"><Icon name="shield" />{t("ข้อมูลนี้ใช้สำหรับการติดตามสุขภาพของคุณ")}</p>
    </form>}
  </main></>;
}
