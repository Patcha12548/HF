# บันทึกสุขภาพหัวใจ

เว็บบันทึกสุขภาพประจำวันสำหรับผู้ป่วยภาวะหัวใจล้มเหลว พร้อมหน้า dashboard สำหรับพยาบาล

## เริ่มต้นใช้งาน

1. ติดตั้ง Node.js รุ่น 20.19 ขึ้นไป
2. ติดตั้ง dependencies ด้วย `npm install`
3. ใช้ `.env.local` สำหรับค่าที่ใช้เฉพาะเครื่องนี้ หากตั้งค่าเครื่องใหม่ ให้คัดลอก `.env.example` เป็น `.env.local` แล้วเติมค่าจากระบบจริง
4. ตั้งค่า LIFF endpoint URL ให้ชี้มายังเว็บนี้ และเปิด scope `profile`
5. รัน `npm run dev` แล้วเปิด `http://localhost:3000`

Environment variables:

- `MONGODB_URI`: connection string ของ MongoDB
- `MONGODB_USERNAME`, `MONGODB_PASSWORD`: เก็บไว้ตาม config เดิม กรณี URI ไม่ได้ใส่ข้อมูลรับรอง
- `MONGODB_DB_NAME`: ชื่อฐานข้อมูล
- `NEXT_PUBLIC_LIFF_ID`: LIFF ID สำหรับ LINE login
- `Admin_User`, `Admin_Password`: ข้อมูลเข้าสู่ระบบพยาบาล ใช้เฉพาะฝั่งเซิร์ฟเวอร์
- `ADMIN_SESSION_SECRET`: secret แบบสุ่มยาวสำหรับเซ็น session ของผู้ดูแล
- `Channel_Access_Token`: สำรองไว้สำหรับการเชื่อม LINE Messaging API ในอนาคต

## เส้นทางหลัก

- `/`: เข้าสู่ระบบ LINE และส่งผู้ใช้ไปลงทะเบียนหรือบันทึกประจำวัน
- `/register`: ลงทะเบียนหรือแก้ไขชื่อ นามสกุล เบอร์โทรศัพท์ เพศ และอายุ
- `/from`: บันทึกสุขภาพของวันนี้ หรือแก้ไขข้อมูลเดิมของวันนั้น
- `/dashboard`: สรุปสถานะสุขภาพและกราฟน้ำหนัก 3 รายการล่าสุด
- `/admin`: เข้าสู่ระบบพยาบาล ดูสถานะการบันทึกวันนี้ และเปิดประวัติรายคน

ระบบใช้วันตามเขตเวลา `Asia/Bangkok` และสร้างดัชนี MongoDB เพื่อป้องกันบันทึกซ้ำในวันเดียวกัน
