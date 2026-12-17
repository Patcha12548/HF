import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { getLineProfile } from "@/lib/line";
import type { Patient } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { accessToken } = await request.json();
    const profile = await getLineProfile(accessToken);
    const patients = await getCollection<Patient>("patients");
    await patients.createIndex({ lineUserId: 1 }, { unique: true });
    const patient = await patients.findOne({ lineUserId: profile.userId });
    return NextResponse.json({ profile: { displayName: profile.displayName, pictureUrl: profile.pictureUrl }, registered: Boolean(patient), patient: patient ? { firstName: patient.firstName, lastName: patient.lastName, phone: patient.phone, sex: patient.sex ?? null, age: patient.age ?? null, diureticMedication: patient.diureticMedication ?? null } : null });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "เกิดข้อผิดพลาด" }, { status: 401 });
  }
}
