import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { bangkokDateKey } from "@/lib/health";
import type { HealthEntry, Patient } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReminderSlot = "morning" | "noon" | "evening" | "bedtime";
type ReminderLog = { _id: string; state: "sending" | "sent" | "failed"; lockedAt: Date; createdAt: Date; sentAt?: Date };

const slots: Record<ReminderSlot, { label: string; start: number; end: number; interval: number }> = {
  morning: { label: "มื้อเช้า", start: 8, end: 10, interval: 30 },
  noon: { label: "มื้อกลางวัน", start: 14, end: 15, interval: 5 },
  evening: { label: "มื้อเย็น", start: 17, end: 19, interval: 30 },
  bedtime: { label: "ก่อนนอน", start: 20, end: 22, interval: 30 },
};

function bangkokTime(now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { hour: value("hour"), minute: value("minute") };
}

function flexReminder(label: string, hour: number, minute: number) {
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return {
    type: "flex",
    altText: `แจ้งเตือนรับประทานยาขับปัสสาวะ ${label} เวลา ${time} น.`,
    contents: {
      type: "bubble",
      size: "kilo",
      header: {
        type: "box", layout: "vertical", backgroundColor: "#167c67", paddingAll: "20px",
        contents: [
          { type: "text", text: "เตือนรับประทานยา", color: "#ffffff", weight: "bold", size: "lg" },
          { type: "text", text: "HEART HEALTH DIARY", color: "#d9f3e8", size: "xs", margin: "sm" },
        ],
      },
      body: {
        type: "box", layout: "vertical", spacing: "md", paddingAll: "20px",
        contents: [
          { type: "text", text: `ถึงเวลายา${label}`, weight: "bold", size: "xl", color: "#183c34", wrap: true },
          { type: "text", text: `เวลา ${time} น.`, size: "md", color: "#527068" },
          { type: "text", text: "เมื่อรับประทานยาแล้ว อย่าลืมกลับไปติ๊กบันทึกช่วงเวลานี้ในแบบฟอร์มสุขภาพประจำวัน", size: "sm", color: "#52645e", wrap: true, margin: "md" },
        ],
      },
      footer: {
        type: "box", layout: "vertical", paddingAll: "16px",
        contents: [{
          type: "button", style: "primary", color: "#167c67",
          action: { type: "uri", label: "เปิดแบบฟอร์มบันทึกยา", uri: "https://liff.line.me/2010750234-n5ttM8hH/from" },
        }],
      },
      styles: { footer: { separator: true, separatorColor: "#e6eeeb" } },
    },
  };
}

async function claimReminder(logs: Awaited<ReturnType<typeof getCollection<ReminderLog>>>, id: string, now: Date) {
  try {
    const result = await logs.updateOne(
      { _id: id, state: { $ne: "sent" }, $or: [{ state: { $ne: "sending" } }, { lockedAt: { $lt: new Date(now.getTime() - 5 * 60_000) } }] },
      { $set: { state: "sending", lockedAt: now }, $setOnInsert: { createdAt: now } },
      { upsert: true },
    );
    return result.upsertedCount === 1 || result.modifiedCount === 1;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return false;
    throw error;
  }
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ error: "LINE_CHANNEL_ACCESS_TOKEN is not configured" }, { status: 503 });

  const now = new Date();
  const { hour, minute } = bangkokTime(now);
  const slot = (Object.keys(slots) as ReminderSlot[]).find((name) => {
    const schedule = slots[name];
    const minuteInInterval = minute % schedule.interval;
    const scheduledMinute = minute - minuteInInterval;
    const scheduledTime = hour * 60 + scheduledMinute;
    return minuteInInterval <= 4 && scheduledTime >= schedule.start * 60 && scheduledTime <= schedule.end * 60;
  });
  if (!slot) return NextResponse.json({ ok: true, sent: 0, reason: "outside reminder window" });
  const scheduledMinute = minute - (minute % slots[slot].interval);

  try {
    const date = bangkokDateKey(now);
    const patients = await getCollection<Patient>("patients");
    const entries = await getCollection<HealthEntry>("entries");
    const logs = await getCollection<ReminderLog>("medication_reminder_logs");
    await logs.createIndex({ createdAt: 1 }, { expireAfterSeconds: 10_368_000 });

    const recipients = await patients.find({ [`diureticMedication.times.${slot}`]: true }).toArray();
    if (!recipients.length) return NextResponse.json({ ok: true, sent: 0, slot, date });
    const dailyEntries = await entries.find({ date, lineUserId: { $in: recipients.map((patient) => patient.lineUserId) } }).toArray();
    const entriesByUser = new Map(dailyEntries.map((entry) => [entry.lineUserId, entry]));
    let sent = 0;
    let skipped = 0;
    let failed = 0;

    for (const patient of recipients) {
      if (entriesByUser.get(patient.lineUserId)?.diuretic?.[slot] === true) { skipped += 1; continue; }
      const id = `${patient.lineUserId}:${date}:${slot}:${String(hour).padStart(2, "0")}${String(scheduledMinute).padStart(2, "0")}`;
      if (!await claimReminder(logs, id, now)) { skipped += 1; continue; }
      try {
        const response = await fetch("https://api.line.me/v2/bot/message/push", {
          method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ to: patient.lineUserId, messages: [flexReminder(slots[slot].label, hour, scheduledMinute)] }),
        });
        if (!response.ok) throw new Error(`LINE API returned ${response.status}`);
        await logs.updateOne({ _id: id }, { $set: { state: "sent", sentAt: new Date() } });
        sent += 1;
      } catch {
        await logs.updateOne({ _id: id }, { $set: { state: "failed" } });
        failed += 1;
      }
    }

    return NextResponse.json({ ok: failed === 0, sent, skipped, failed, slot, date, time: `${String(hour).padStart(2, "0")}:${String(scheduledMinute).padStart(2, "0")}` }, { status: failed ? 502 : 200 });
  } catch (error) {
    console.error("Medication reminder job failed", error);
    return NextResponse.json({ error: "Medication reminder job failed" }, { status: 500 });
  }
}
