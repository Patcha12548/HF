import type { Metadata } from "next";
import { Kanit } from "next/font/google";
import { LanguageProvider } from "@/components/language";
import "./globals.css";

const kanit = Kanit({
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-kanit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Heart Health Diary | บันทึกสุขภาพหัวใจ",
  description: "Daily heart health diary for people living with heart failure. | บันทึกสุขภาพประจำวันสำหรับผู้ป่วยภาวะหัวใจล้มเหลว",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th" className={kanit.variable}><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
