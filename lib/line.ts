export async function getLineProfile(accessToken: string) {
  if (!accessToken || accessToken.length > 4096) throw new Error("กรุณาเข้าสู่ระบบ LINE อีกครั้ง");
  let response: Response;
  try {
    response = await fetch("https://api.line.me/v2/profile", {
      headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store",
    });
  } catch {
    throw new Error("เซิร์ฟเวอร์เชื่อมต่อ LINE ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือ DNS ของเครื่องที่รันเว็บ แล้วลองใหม่");
  }
  if (!response.ok) throw new Error("ยืนยันบัญชี LINE ไม่สำเร็จ กรุณาเข้าสู่ระบบใหม่");
  return response.json() as Promise<{ userId: string; displayName: string; pictureUrl?: string }>;
}
