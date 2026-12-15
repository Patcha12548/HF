import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { bangkokDateKey, summarize } from "@/lib/health";
import { getCollection } from "@/lib/db";
import type { HealthEntry, Patient } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
  try {
    const patientsCollection = await getCollection<Patient>("patients");
    const entriesCollection = await getCollection<HealthEntry>("entries");
    const patients = await patientsCollection.find({}).sort({ firstName: 1, lastName: 1 }).toArray();
    const today = bangkokDateKey();
    const entries = await entriesCollection.find({ date: { $lte: today } }).sort({ date: -1 }).toArray();
    const rows = patients.map((patient) => {
      const history = entries.filter((entry) => entry.lineUserId === patient.lineUserId);
      const todayEntry = history.find((entry) => entry.date === today) ?? null;
      const recent = todayEntry ? history.filter((entry) => entry.date <= today).slice(0, 2) : [];
      return { patient: { firstName: patient.firstName, lastName: patient.lastName, phone: patient.phone, sex: patient.sex ?? null, age: patient.age ?? null }, todayEntry, status: todayEntry ? summarize(todayEntry, recent) : null, history: history.map(({ lineUserId: _lineUserId, ...entry }) => entry) };
    });
    return NextResponse.json({ today, rows }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "อ่านข้อมูลจากฐานข้อมูลไม่สำเร็จ" }, { status: 500 });
  }
}
