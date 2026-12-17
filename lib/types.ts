export type Edema = "none" | "ankle" | "shin";
export type Breathlessness = "normal" | "fast_walk" | "rest_or_faint";
export type SleepStatus = "flat" | "cough_or_breathless" | "cannot_lie_flat";
export type HealthStatus = "good" | "caution" | "danger";
export type OverallStatus = HealthStatus;
export type PatientSex = "male" | "female";

export interface Patient {
  lineUserId: string;
  firstName: string;
  lastName: string;
  phone: string;
  sex?: PatientSex;
  age?: number;
  diureticMedication?: { name: "Furosemide"; doseMg: number; times: { morning: boolean; noon: boolean; evening: boolean; bedtime: boolean } } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface HealthEntry {
  lineUserId: string;
  date: string;
  weight: number;
  edema: Edema;
  breathlessness: Breathlessness;
  sleep: SleepStatus;
  systolic: number;
  diastolic: number;
  pulse: number;
  diuretic: { morning: boolean; noon: boolean; evening: boolean; bedtime: boolean };
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export type HealthEntryInput = Omit<HealthEntry, "lineUserId" | "date" | "createdAt" | "updatedAt">;
