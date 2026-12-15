import { NextResponse } from "next/server";
import { adminCookie, createAdminToken } from "@/lib/admin-auth";
import { timingSafeEqual } from "node:crypto";

function equal(a: string, b: string) {
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function POST(request: Request) {
  const { username = "", password = "" } = await request.json().catch(() => ({}));
  if (!process.env.Admin_User || !process.env.Admin_Password || !equal(String(username), process.env.Admin_User) || !equal(String(password), process.env.Admin_Password)) {
    return NextResponse.json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookie.name, createAdminToken(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: adminCookie.maxAge });
  return response;
}
