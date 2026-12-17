import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { getLineProfile } from "@/lib/line";
import type { Patient } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { accessToken, firstName, lastName, phone, sex, age, diureticName, diureticDoseMg, diureticTimes } = await request.json();
    const cleanFirst = String(firstName ?? "").trim();
    const cleanLast = String(lastName ?? "").trim();
    const cleanPhone = String(phone ?? "").replace(/[\s-]/g, "");
    if (!cleanFirst || !cleanLast || cleanFirst.length > 100 || cleanLast.length > 100) return NextResponse.json({ error: "กรุณากรอกชื่อและนามสกุลให้ครบ" }, { status: 400 });
    if (!/^0[968]\d{8}$/.test(cleanPhone)) return NextResponse.json({ error: "กรุณากรอกเบอร์โทรศัพท์ 10 หลัก โดยขึ้นต้นด้วย 09, 08 หรือ 06" }, { status: 400 });
    if (sex !== "male" && sex !== "female") return NextResponse.json({ error: "กรุณาเลือกเพศ" }, { status: 400 });
    if (!Number.isInteger(age) || age < 1 || age > 120) return NextResponse.json({ error: "กรุณากรอกอายุตั้งแต่ 1 ถึง 120 ปี" }, { status: 400 });
    let diureticMedication: Patient["diureticMedication"] = null;
    if (diureticName) {
      if (diureticName !== "Furosemide") return NextResponse.json({ error: "กรุณาเลือกยาขับปัสสาวะจากรายการ" }, { status: 400 });
      if (!Number.isInteger(diureticDoseMg) || diureticDoseMg < 1 || diureticDoseMg > 200) return NextResponse.json({ error: "กรุณากรอกขนาดยา 1–200 mg" }, { status: 400 });
      const times = { morning: diureticTimes?.morning === true, noon: diureticTimes?.noon === true, evening: diureticTimes?.evening === true, bedtime: diureticTimes?.bedtime === true };
      if (!Object.values(times).some(Boolean)) return NextResponse.json({ error: "กรุณาเลือกช่วงเวลารับประทานยาอย่างน้อย 1 ช่วง" }, { status: 400 });
      diureticMedication = { name: "Furosemide", doseMg: diureticDoseMg, times };
    }
    const profile = await getLineProfile(accessToken);
    const patients = await getCollection<Patient>("patients");
    await patients.createIndex({ lineUserId: 1 }, { unique: true });
    const now = new Date();
    await patients.updateOne({ lineUserId: profile.userId }, { $set: { firstName: cleanFirst, lastName: cleanLast, phone: cleanPhone, sex, age, diureticMedication, updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "บันทึกข้อมูลไม่สำเร็จ" }, { status: 400 });
  }
}
