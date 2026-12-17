import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { bangkokDateKey, summarize } from "@/lib/health";
import { getLineProfile } from "@/lib/line";
import type { HealthEntry, HealthEntryInput, Patient } from "@/lib/types";

async function identity(request: Request) {
  const body = await request.clone().json().catch(() => ({}));
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || body.accessToken;
  const profile = await getLineProfile(token);
  const patients = await getCollection<Patient>("patients");
  const patient = await patients.findOne({ lineUserId: profile.userId });
  if (!patient) throw new Error("กรุณาลงทะเบียนข้อมูลผู้ป่วยก่อน");
  return profile.userId;
}

export async function GET(request: Request) {
  try {
    const lineUserId = await identity(request);
    const entries = await getCollection<HealthEntry>("entries");
    await entries.createIndex({ lineUserId: 1, date: -1 });
    const records = await entries.find({ lineUserId }).sort({ date: -1 }).limit(30).toArray();
    const today = bangkokDateKey();
    const todayEntry = records.find((record) => record.date === today) ?? null;
    const recent = records.filter((record) => record.date <= (todayEntry?.date ?? today)).slice(0, 2);
    const withoutLineId = (entry: HealthEntry) => { const { lineUserId: _lineUserId, ...safeEntry } = entry; return safeEntry; };
    return NextResponse.json({ today, todayEntry: todayEntry ? withoutLineId(todayEntry) : null, recent: records.slice(0, 3).map(withoutLineId), status: todayEntry ? summarize(todayEntry, recent) : null }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "โหลดข้อมูลไม่สำเร็จ" }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const lineUserId = await identity(new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(body) }));
    const input = body.entry as HealthEntryInput;
    const valid = typeof input?.weight === "number" && input.weight >= 20 && input.weight <= 300
      && ["none", "ankle", "shin"].includes(input.edema)
      && ["normal", "fast_walk", "rest_or_faint"].includes(input.breathlessness)
      && ["flat", "cough_or_breathless", "cannot_lie_flat"].includes(input.sleep)
      && Number.isInteger(input.systolic) && input.systolic >= 50 && input.systolic <= 280
      && Number.isInteger(input.diastolic) && input.diastolic >= 30 && input.diastolic <= 180
      && Number.isInteger(input.pulse) && input.pulse >= 25 && input.pulse <= 240
      && typeof input.notes === "string" && input.notes.length <= 2000
      && input.diuretic && [input.diuretic.morning, input.diuretic.noon, input.diuretic.evening, input.diuretic.bedtime].every((value) => typeof value === "boolean");
    if (!valid) return NextResponse.json({ error: "ข้อมูลไม่ครบหรือไม่อยู่ในช่วงที่กำหนด กรุณาตรวจสอบอีกครั้ง" }, { status: 400 });
    const entries = await getCollection<HealthEntry>("entries");
    await entries.createIndex({ lineUserId: 1, date: 1 }, { unique: true });
    const date = bangkokDateKey();
    const now = new Date();
    await entries.updateOne({ lineUserId, date }, { $set: { ...input, updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true });
    return NextResponse.json({ ok: true, date });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "บันทึกข้อมูลไม่สำเร็จ" }, { status: 400 });
  }
}
