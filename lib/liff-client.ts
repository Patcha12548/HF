"use client";

import liff from "@line/liff";

let initialized = false;
export function isLocalDevelopment() {
  return typeof window !== "undefined" && window.location.protocol !== "https:";
}

function liffAppUrl() {
  const id = process.env.NEXT_PUBLIC_LIFF_ID;
  if (!id) throw new Error("ยังไม่ได้ตั้งค่า LIFF ID ใน .env");
  return `https://liff.line.me/${id}`;
}

export async function initLiff() {
  const id = process.env.NEXT_PUBLIC_LIFF_ID;
  if (!id) throw new Error("ยังไม่ได้ตั้งค่า LIFF ID ใน .env");
  if (!initialized) { await liff.init({ liffId: id }); initialized = true; }
  return liff;
}

export async function beginLiffLogin() {
  if (isLocalDevelopment()) {
    window.location.assign(liffAppUrl());
    return;
  }
  const client = await initLiff();
  if (!client.isLoggedIn()) client.login();
  else window.location.reload();
}

export function liffToken(client: typeof liff) {
  const token = client.getAccessToken();
  if (!token) throw new Error("กรุณาเข้าสู่ระบบ LINE");
  return token;
}
