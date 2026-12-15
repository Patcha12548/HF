import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "บันทึกสุขภาพหัวใจ",
  description: "บันทึกสุขภาพประจำวันสำหรับผู้ป่วยภาวะหัวใจล้มเหลว",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
