import type { Breathlessness, Edema, HealthEntry, OverallStatus, SleepStatus } from "./types";

export const edemaOptions: { value: Edema; label: string; status: "excellent" | "caution" }[] = [
  { value: "none", label: "ไม่บวม", status: "excellent" },
  { value: "ankle", label: "บวมแค่ข้อเท้า", status: "caution" },
  { value: "shin", label: "บวมที่หน้าแข้ง", status: "caution" },
];
export const breathOptions: { value: Breathlessness; label: string; status: "excellent" | "caution" | "danger" }[] = [
  { value: "normal", label: "ไม่เหนื่อยเวลาเดินหรือขึ้นบันได", status: "excellent" },
  { value: "fast_walk", label: "เหนื่อยเวลาเดินเร็ว", status: "caution" },
  { value: "rest_or_faint", label: "อยู่เฉย ๆ ก็เหนื่อย / หน้ามืดจะเป็นลม", status: "danger" },
];
export const sleepOptions: { value: SleepStatus; label: string; status: "excellent" | "caution" | "danger" }[] = [
  { value: "flat", label: "นอนราบได้", status: "excellent" },
  { value: "cough_or_breathless", label: "นอนแล้วไอหรือเหนื่อย", status: "caution" },
  { value: "cannot_lie_flat", label: "นอนราบไม่ได้", status: "danger" },
];

export function weightStatus(entries: Pick<HealthEntry, "weight">[]): "excellent" | "caution" | "danger" {
  if (entries.length < 2) return "excellent";
  const change = Math.abs(entries[0].weight - entries[1].weight);
  if (change >= 2) return "danger";
  if (change > 0.5) return "caution";
  return "excellent";
}

export function summarize(entry: HealthEntry, recent: Pick<HealthEntry, "weight">[]) {
  const w = weightStatus(recent);
  const b = breathOptions.find((x) => x.value === entry.breathlessness)!.status;
  const s = sleepOptions.find((x) => x.value === entry.sleep)!.status;
  const e = edemaOptions.find((x) => x.value === entry.edema)!.status;
  let overall: OverallStatus = "caution";
  if (w === "excellent" && b === "excellent" && s === "excellent" && e === "excellent") overall = "excellent";
  else if (w === "excellent" && b === "caution" && s === "excellent" && e === "excellent") overall = "good";
  else if (w === "danger" && b === "danger" && s === "danger") overall = e === "caution" ? "see_doctor" : "danger";
  return { weight: w, breathlessness: b, sleep: s, edema: e, overall };
}

export const statusLabels: Record<OverallStatus | "excellent" | "caution", string> = {
  excellent: "ดีเยี่ยม", good: "ดี", caution: "ต้องระวัง", danger: "อันตราย", see_doctor: "ควรพบแพทย์โดยเร็ว",
};

export function bangkokDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((x) => x.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
