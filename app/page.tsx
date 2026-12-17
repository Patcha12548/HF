"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { beginLiffLogin, initLiff, isLocalDevelopment, liffToken } from "@/lib/liff-client";
import { Icon } from "@/components/icon";
import { LanguageSwitcher, useLanguage } from "@/components/language";

export default function Home() {
  const { t, language } = useLanguage();
  const router = useRouter();
  const [message, setMessage] = useState("กำลังเตรียมเข้าสู่ระบบ LINE…");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    async function start() {
      if (isLocalDevelopment()) { setMessage("เปิดผ่าน LIFF เพื่อเข้าสู่ระบบ LINE"); return; }
      try {
        const liff = await initLiff();
        if (!active) return;
        if (!liff.isLoggedIn()) { setMessage("เข้าสู่ระบบ LINE เพื่อเริ่มบันทึกสุขภาพ"); return; }
        setMessage("กำลังตรวจสอบข้อมูลของคุณ…");
        const response = await fetch("/api/line/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessToken: liffToken(liff) }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        router.replace(data.registered ? "/from" : "/register");
      } catch (error) { if (active) setMessage(error instanceof Error ? error.message : "เชื่อมต่อ LINE ไม่สำเร็จ"); }
    }
    start(); return () => { active = false; };
  }, [router]);
  async function login() {
    setBusy(true);
    try { await beginLiffLogin(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "เชื่อมต่อ LINE ไม่สำเร็จ"); setBusy(false); }
  }
  return <main className="login-layout">
    <LanguageSwitcher className="login-language" /><section className="login-intro"><div className="brand"><span className="brand-mark"><Icon name="pulse" /></span><span>{t("บันทึกสุขภาพหัวใจ")}</span></div>
      <div className="intro-copy"><div className="heart-art"><Icon name="heart" /></div><p className="eyebrow">{t("ดูแลหัวใจในทุกวัน")}</p><h1>{language === "en" ? "Every day matters" : <>ทุกวันของคุณ<br />มีความหมาย</>}</h1><p>{t("บันทึกสุขภาพง่าย ๆ ให้คุณและทีมดูแลเห็นความเปลี่ยนแปลงได้ใกล้ชิดขึ้น")}</p></div>
      <p className="intro-foot">{t("พื้นที่ส่วนตัวสำหรับการดูแลสุขภาพของคุณ")}</p>
    </section>
    <section className="login-side"><div className="login-box"><span className="section-icon"><Icon name="lock" /></span><h2>{t("ยินดีต้อนรับ")}</h2><p className="muted">{t("เข้าสู่ระบบด้วย LINE เพื่อบันทึกและติดตามสุขภาพประจำวัน")}</p><div className="login-status"><span className="status-dot" />{t(message)}</div><button className="line-button" onClick={login} disabled={busy}><span className="line-logo">LINE</span>{t(busy ? "กำลังเชื่อมต่อ…" : "เข้าสู่ระบบด้วย LINE")}<Icon name="arrow" /></button><div className="privacy-note"><Icon name="shield" /><span>{t("ข้อมูลของคุณจะถูกจัดเก็บอย่างเป็นส่วนตัว")}</span></div><a className="admin-link" href="/admin">{t("สำหรับพยาบาลและผู้ดูแล")} <Icon name="arrow" /></a></div></section>
  </main>;
}
