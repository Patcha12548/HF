import type { Breathlessness, Edema, HealthEntry, HealthStatus, OverallStatus, SleepStatus } from "./types";

export const edemaOptions: { value: Edema; label: string; status: HealthStatus }[] = [
  { value: "none", label: "ไม่บวม", status: "good" },
  { value: "ankle", label: "บวมแค่ข้อเท้า", status: "caution" },
  { value: "shin", label: "บวมที่หน้าแข้ง", status: "danger" },
];
export const breathOptions: { value: Breathlessness; label: string; status: HealthStatus }[] = [
  { value: "normal", label: "ไม่เหนื่อยเวลาเดินหรือขึ้นบันได", status: "good" },
  { value: "fast_walk", label: "เหนื่อยเวลาเดินเร็ว", status: "caution" },
  { value: "rest_or_faint", label: "อยู่เฉย ๆ ก็เหนื่อย / หน้ามืดจะเป็นลม", status: "danger" },
];
export const sleepOptions: { value: SleepStatus; label: string; status: HealthStatus }[] = [
  { value: "flat", label: "นอนราบได้", status: "good" },
  { value: "cough_or_breathless", label: "นอนแล้วไอหรือเหนื่อย (เหนื่อยต้องลุกมานั่ง)", status: "caution" },
  { value: "cannot_lie_flat", label: "นอนราบไม่ได้เลย", status: "danger" },
];

export function weightStatus(entries: Pick<HealthEntry, "weight">[]): HealthStatus {
  if (entries.length < 2) return "good";
  const change = Math.abs(entries[0].weight - entries[1].weight);
  if (change >= 2) return "danger";
  if (change > 0.5) return "caution";
  return "good";
}

export function summarize(entry: HealthEntry, recent: Pick<HealthEntry, "weight">[]) {
  const w = weightStatus(recent);
  const b = breathOptions.find((x) => x.value === entry.breathlessness)!.status;
  const s = sleepOptions.find((x) => x.value === entry.sleep)!.status;
  const e = edemaOptions.find((x) => x.value === entry.edema)!.status;
  const componentStatuses: HealthStatus[] = [w, e, b, s];
  const overall: OverallStatus = componentStatuses.includes("danger")
    ? "danger"
    : componentStatuses.includes("caution")
      ? "caution"
      : "good";
  return { weight: w, breathlessness: b, sleep: s, edema: e, overall };
}

export const statusLabels: Record<HealthStatus, string> = {
  good: "ดี", caution: "ต้องระวัง", danger: "อันตราย",
};

export function bangkokDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find((x) => x.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
