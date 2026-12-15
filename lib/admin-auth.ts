import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "hf_admin";
const maxAge = 60 * 60 * 8;
function signature(payload: string) {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.Admin_Password;
  if (!secret) throw new Error("Missing admin session signing secret");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}
export function createAdminToken() {
  const payload = `${Date.now() + maxAge * 1000}`;
  return `${payload}.${signature(payload)}`;
}
export function validAdminToken(token?: string) {
  if (!token) return false;
  const [payload, supplied] = token.split(".");
  if (!payload || !supplied || Number(payload) < Date.now()) return false;
  const expected = signature(payload);
  const a = Buffer.from(supplied); const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function isAdmin() {
  return validAdminToken((await cookies()).get(cookieName)?.value);
}
export const adminCookie = { name: cookieName, maxAge };
