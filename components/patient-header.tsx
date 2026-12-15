import Link from "next/link";
import { Icon } from "./icon";

export function PatientHeader({ current = "" }: { current?: string }) {
  return <header className="patient-header"><Link className="brand" href="/dashboard"><span className="brand-mark"><Icon name="pulse" /></span><span>บันทึกสุขภาพหัวใจ</span></Link><nav><Link className={current === "form" ? "active" : ""} href="/from">บันทึกวันนี้</Link><Link className={current === "dashboard" ? "active" : ""} href="/dashboard">สุขภาพของฉัน</Link><Link className={current === "register" ? "active" : ""} href="/register">ข้อมูลส่วนตัว</Link></nav></header>;
}
