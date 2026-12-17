import Link from "next/link";
import { Icon } from "./icon";
import { LanguageSwitcher, useLanguage } from "./language";

export function PatientHeader({ current = "" }: { current?: string }) {
  const { t } = useLanguage();
  return <header className="patient-header"><Link className="brand" href="/dashboard"><span className="brand-mark"><Icon name="pulse" /></span><span>{t("บันทึกสุขภาพหัวใจ")}</span></Link><nav><Link className={current === "form" ? "active" : ""} href="/from">{t("บันทึกวันนี้")}</Link><Link className={current === "dashboard" ? "active" : ""} href="/dashboard">{t("สุขภาพของฉัน")}</Link><Link className={current === "register" ? "active" : ""} href="/register">{t("ข้อมูลส่วนตัว")}</Link></nav><LanguageSwitcher /></header>;
}
