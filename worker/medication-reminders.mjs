import { existsSync } from "node:fs";
import cron from "node-cron";
import { MongoClient } from "mongodb";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const { MONGODB_URI, MONGODB_USERNAME, MONGODB_PASSWORD, MONGODB_DB_NAME, LINE_CHANNEL_ACCESS_TOKEN } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is required to run the reminder worker");
if (!LINE_CHANNEL_ACCESS_TOKEN) throw new Error("LINE_CHANNEL_ACCESS_TOKEN is required to run the reminder worker");

const slots = {
  morning: { label: "มื้อเช้า", start: 8 * 60, end: 10 * 60, interval: 30 },
  noon: { label: "มื้อกลางวัน", start: 14 * 60, end: 15 * 60, interval: 5 },
  evening: { label: "มื้อเย็น", start: 17 * 60, end: 19 * 60, interval: 30 },
  bedtime: { label: "ก่อนนอน", start: 20 * 60, end: 22 * 60, interval: 30 },
};

function bangkokTime(date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const value = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { hour: value("hour"), minute: value("minute") };
}

function bangkokDateKey(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type).value;
  return value("year") + "-" + value("month") + "-" + value("day");
}

function flexReminder(label, hour, minute) {
  const time = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  return {
    type: "flex",
    altText: "แจ้งเตือนรับประทานยาขับปัสสาวะ " + label + " เวลา " + time + " น.",
    contents: {
      type: "bubble", size: "kilo",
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
          { type: "text", text: "ถึงเวลายา" + label, weight: "bold", size: "xl", color: "#183c34", wrap: true },
          { type: "text", text: "เวลา " + time + " น.", size: "md", color: "#527068" },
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

const mongoOptions = MONGODB_USERNAME
  ? { auth: { username: MONGODB_USERNAME, password: MONGODB_PASSWORD || "" } }
  : {};
const client = new MongoClient(MONGODB_URI, mongoOptions);
await client.connect();
const db = client.db(MONGODB_DB_NAME || "heart_failure_monitor");
const patients = db.collection("patients");
const entries = db.collection("entries");
const reminderLogs = db.collection("medication_reminder_logs");
await reminderLogs.createIndex({ createdAt: 1 }, { expireAfterSeconds: 10_368_000 });

async function claimReminder(id, now) {
  try {
    const result = await reminderLogs.updateOne(
      { _id: id, state: { $ne: "sent" }, $or: [{ state: { $ne: "sending" } }, { lockedAt: { $lt: new Date(now.getTime() - 5 * 60_000) } }] },
      { $set: { state: "sending", lockedAt: now }, $setOnInsert: { createdAt: now } },
      { upsert: true },
    );
    return result.upsertedCount === 1 || result.modifiedCount === 1;
  } catch (error) {
    if (error?.code === 11000) return false;
    throw error;
  }
}

async function sendReminder(patient, date, slot, hour, minute, now) {
  if (await entries.findOne({ lineUserId: patient.lineUserId, date: date, ["diuretic." + slot]: true }, { projection: { _id: 1 } })) return "skipped";
  const id = patient.lineUserId + ":" + date + ":" + slot + ":" + String(hour).padStart(2, "0") + String(minute).padStart(2, "0");
  if (!await claimReminder(id, now)) return "skipped";

  try {
    const response = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: { Authorization: "Bearer " + LINE_CHANNEL_ACCESS_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({ to: patient.lineUserId, messages: [flexReminder(slots[slot].label, hour, minute)] }),
    });
    if (!response.ok) throw new Error("LINE Messaging API returned " + response.status);
    await reminderLogs.updateOne({ _id: id }, { $set: { state: "sent", sentAt: new Date() } });
    return "sent";
  } catch (error) {
    await reminderLogs.updateOne({ _id: id }, { $set: { state: "failed" } });
    console.error("Could not send a medication reminder", error);
    return "failed";
  }
}

async function sendDueReminders() {
  const now = new Date();
  const { hour, minute } = bangkokTime(now);
  const currentMinute = hour * 60 + minute;
  const slot = Object.keys(slots).find((name) => {
    const schedule = slots[name];
    return currentMinute >= schedule.start && currentMinute <= schedule.end && minute % schedule.interval === 0;
  });
  if (!slot) return;

  const date = bangkokDateKey(now);
  const recipients = await patients.find({ ["diureticMedication.times." + slot]: true }).toArray();
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  for (let index = 0; index < recipients.length; index += 10) {
    const results = await Promise.all(recipients.slice(index, index + 10).map((patient) => sendReminder(patient, date, slot, hour, minute, now)));
    sent += results.filter((result) => result === "sent").length;
    skipped += results.filter((result) => result === "skipped").length;
    failed += results.filter((result) => result === "failed").length;
  }
  console.info("Medication reminder run " + date + " " + String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0") + " (" + slot + "): sent=" + sent + ", skipped=" + skipped + ", failed=" + failed);
}

const task = cron.schedule("*/5 * * * *", () => sendDueReminders(), {
  timezone: "Asia/Bangkok", noOverlap: true, name: "heart-failure-medication-reminders",
});
console.info("Medication reminder worker started. Next run: " + (task.getNextRun()?.toISOString() || "unknown"));

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  task.stop();
  await client.close();
  process.exit(0);
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
