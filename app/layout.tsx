import type { Metadata } from "next";
import { Kanit } from "next/font/google";
import "./globals.css";

const kanit = Kanit({
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-kanit",
  display: "swap",
});

export const metadata: Metadata = {
  title: "บันทึกสุขภาพหัวใจ",
  description: "บันทึกสุขภาพประจำวันสำหรับผู้ป่วยภาวะหัวใจล้มเหลว",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th" className={kanit.variable}><body>{children}</body></html>;
}
