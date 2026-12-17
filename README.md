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
- `LINE_CHANNEL_ACCESS_TOKEN`: channel access token ของ LINE Messaging API สำหรับส่ง Flex message
- `CRON_SECRET`: secret แบบสุ่มยาวสำหรับป้องกัน endpoint แจ้งเตือนยา

## เส้นทางหลัก

- `/`: เข้าสู่ระบบ LINE และส่งผู้ใช้ไปลงทะเบียนหรือบันทึกประจำวัน
- `/register`: ลงทะเบียนหรือแก้ไขชื่อ นามสกุล เบอร์โทรศัพท์ เพศ และอายุ
- `/from`: บันทึกสุขภาพของวันนี้ หรือแก้ไขข้อมูลเดิมของวันนั้น
- `/dashboard`: สรุปสถานะสุขภาพและกราฟน้ำหนัก 3 รายการล่าสุด
- `/admin`: เข้าสู่ระบบพยาบาล ดูสถานะการบันทึกวันนี้ และเปิดประวัติรายคน

ระบบใช้วันตามเขตเวลา `Asia/Bangkok` และสร้างดัชนี MongoDB เพื่อป้องกันบันทึกซ้ำในวันเดียวกัน

## แจ้งเตือนยาขับปัสสาวะผ่าน LINE OA

- ผู้ป่วยต้องเพิ่ม LINE OA เป็นเพื่อน และลงทะเบียน Furosemide พร้อมช่วงเวลารับประทานที่ต้องการ
- ตั้ง `LINE_CHANNEL_ACCESS_TOKEN` จาก Messaging API channel และ `CRON_SECRET` เป็น secret เดียวกันทั้งใน Vercel และบริการเรียกงานตามเวลา
- ตั้งบริการ cron ภายนอกให้เรียก `GET https://<โดเมนเว็บ>/api/cron/medication-reminders` ทุก 5 นาที พร้อม header `Authorization: Bearer <CRON_SECRET>` ตลอดวัน ระบบจะเตือนมื้อกลางวันเวลา 14:00–15:00 ทุก 5 นาที ส่วนมื้อเช้า 08:00–10:00 มื้อเย็น 17:00–19:00 และก่อนนอน 20:00–22:00 เตือนทุก 30 นาที ตามเวลาไทย
- ระบบจะข้ามการส่งทันทีเมื่อพบว่าติ๊กเวลานั้นในบันทึกของวันแล้ว และมีการป้องกันการส่งซ้ำในรอบเวลาเดียวกัน
- Flex message เปิดแบบฟอร์มผ่าน LIFF URL `https://liff.line.me/2010750234-n5ttM8hH/from`

Vercel Hobby เรียก cron ได้สูงสุดวันละครั้ง จึงไม่สามารถทำรอบ 5 นาทีตามนี้ด้วย Vercel Cron บนแผน Hobby ได้ ต้องใช้บริการ cron ภายนอกหรือแผนที่รองรับความถี่ดังกล่าว ([Vercel Cron limits](https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan)).
