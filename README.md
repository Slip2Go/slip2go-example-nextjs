# Slip2Go API Playground สำหรับ Next.js

ทดลองตรวจสลิปธนาคารและ TrueMoney สร้าง QR พร้อมเพย์ ดึงข้อมูลร้านค้า และดูตัวอย่าง Queue พร้อม JSON ทั้ง 11 API บนเครื่องของคุณ

[คู่มือสำหรับนักพัฒนา](https://slip2go.com/guide) · [คู่มือ Queue](https://slip2go.com/guide/api-documentation/queue-api/qr-code) · [ตัวอย่างภาษาอื่น](https://github.com/Slip2Go/slip2go-examples)

## เปิดในเครื่อง

ดาวน์โหลด ZIP จากสาขาที่มีโค้ดแล้วแตกไฟล์ หรือใช้ Git เพื่อดึงสาขาของ PR

~~~sh
git clone --branch feat/nextjs-playground https://github.com/Slip2Go/slip2go-example-nextjs.git
cd slip2go-example-nextjs
~~~

ใช้ Node.js 24 ขึ้นไปกับ npm ภายในโฟลเดอร์ที่มีไฟล์ `package.json` ให้รัน

~~~sh
npm ci
npm run dev
~~~

เปิด [http://127.0.0.1:3394](http://127.0.0.1:3394) เพื่อใช้โหมด **Test** กด Ctrl+C เพื่อปิดเซิร์ฟเวอร์ ทดสอบโค้ดแบบออฟไลน์ด้วย `npm test` หากต้องการทดสอบ production build ให้รัน `npm run build` แล้ว `npm start`

## เชื่อมกับ Next.js

- [app/Playground.jsx](./app/Playground.jsx) แสดงฟอร์ม React และผลตอบกลับ หน้ารันใน App Router
- [app/run/route.js](./app/run/route.js) รับ POST ใน Node.js runtime จากฟอร์มในเครื่อง
- [src/handler.mjs](./src/handler.mjs) ตรวจข้อมูลและแยกโหมด Test กับ Live
- [lib/request.mjs](./lib/request.mjs) สร้าง JSON หรือ multipart และจัดข้อมูลสำหรับแท็บ Request
- [src/live.mjs](./src/live.mjs) ส่งคำขอจากเซิร์ฟเวอร์ด้วย fetch คีย์ที่กำหนดใน `.env.local` ห้ามใช้ชื่อที่ขึ้นต้นด้วย `NEXT_PUBLIC_`
- [src/test-mode.mjs](./src/test-mode.mjs) จำลองผลจาก [samples.json](./src/samples.json)

## วิธีลองใน Test

เลือก **ตรวจด้วย QR Code** แล้วเลือก **ตรวจเลข ชื่อ และประเภทบัญชี** กดส่งตรวจสลิป จะเห็นการรอประมาณ 1–3 วินาที ตามด้วยข้อมูลสรุปและแท็บ Response สลับไปที่ Request เพื่อดูข้อมูลที่ส่ง กดคัดลอกเพื่อเก็บ JSON ของแท็บที่เลือก

สลิปตัวอย่างมียอด 199.00 บาท โอนวันที่ 22 ธันวาคม 2569 เวลา 10:30 น. ตามเวลาไทย เลขบัญชีจำลอง 0000001234 ชื่อร้านตัวอย่าง หรือ Demo Store ประเภท 01004 สำหรับ TrueMoney ใช้เบอร์จำลอง 0800001234

![หน้าจอ Next.js Playground แสดงผลตรวจบัญชีผู้รับพร้อม JSON](./docs/playground.png)

| เลือกเงื่อนไข | สิ่งที่ลอง | ผลตัวอย่าง |
| --- | --- | --- |
| ตรวจสลิปอย่างเดียว | ไม่ส่งเงื่อนไขเพิ่ม | 200000 พบสลิป |
| ตรวจสลิปซ้ำ | เลือกเคยใช้แล้วหรือยังไม่เคยใช้ | 200501 หรือ 200200 |
| วันที่และเวลา | ตั้งให้โอนตั้งแต่ 10:31 น. ในวันเดียวกัน | 200403 |
| จำนวนเงิน | ตั้งเท่ากับ 250 บาท | 200402 |
| เลขบัญชี | ใส่ 0000001234 | 200200 |
| ชื่อบัญชี | เลือกภาษาไทยหรืออังกฤษแล้วกรอกชื่อ | 200200 เมื่อชื่อตรง |
| ประเภทบัญชี | เลือก 01004 | 200200 |
| ทั้งสามอย่าง | ตรวจเลข ชื่อ และประเภทผู้รับในรายการเดียว | 200200 เมื่อครบตรงกัน |
| บัญชีไม่ตรง | ลองค่าเลขท้าย 9876 แล้วแก้กลับเป็น 1234 | 200401 แล้วเปลี่ยนเป็น 200200 |

Test ใช้ผลจำลองจาก `src/samples.json` เสมอ ไม่มีการตรวจภาพจริง ไม่มีการติดต่อธนาคาร และไม่มีการสร้าง QR ใช้ชำระได้จริง ค่าที่ขึ้นต้นด้วย DEMO และลิงก์ example.invalid มีไว้สาธิต ใช้ไฟล์ตัวอย่างโดยเว้นช่องไฟล์ว่างได้ การตรวจซ้ำใช้สถานการณ์ที่เลือก ไม่มีการเก็บประวัติไว้ข้ามคำขอ

## การใช้ Live

โหมด Live จะเรียก Slip2Go Connect เมื่อกดส่ง และอาจใช้โควตาของร้าน ใช้เฉพาะข้อมูลที่ได้รับอนุญาต

1. เลือก Live ใส่ Connect URL เช่น `https://connect.slip2go.com` โดยไม่เติม `/api` ต่อท้าย และใส่ Secret Key โดยไม่เติม `Bearer`
2. เลือก REST Secret Key สำหรับ 10 API แรก ใช้ Queue Secret Key สำหรับ Queue เท่านั้น เมื่อสลับกลุ่มคีย์ ช่องคีย์เดิมจะถูกล้าง
3. หากตั้งค่าฝั่งเซิร์ฟเวอร์ ให้ใช้ [ไฟล์ตัวอย่าง](./.env.example) เป็นแนวทางแล้วกรอก `SLIP2GO_API_URL`, `SLIP2GO_REST_KEY` หรือ `SLIP2GO_QUEUE_KEY` ใน `.env.local` และเริ่มเซิร์ฟเวอร์ใหม่ คีย์ในฟอร์มจะมีลำดับก่อนคีย์ในไฟล์
4. ปลายทางเริ่มต้นคือ `https://connect.slip2go.com` หากร้านได้รับ HTTPS origin อื่นภายใต้โดเมน slip2go.com ให้กำหนด `SLIP2GO_API_URL` ตามที่ได้รับ ใช้พอร์ต 3394 ในเครื่องตามคำสั่งข้างต้น
5. ตรวจทั้ง HTTP status และรหัส `code` หากหมดเวลาให้ตรวจประวัติก่อนส่งซ้ำ ไม่มีการส่งซ้ำอัตโนมัติหรือสร้างผลจำลองแทนคำตอบ Live

ตัวอย่างนี้ใช้ในเครื่องเท่านั้น เก็บคีย์ของระบบจริงไว้บนเซิร์ฟเวอร์ ห้ามแนบไฟล์ตั้งค่า คีย์ ภาพสลิป หรือข้อมูลบัญชีจริงใน Git และ Issues

## API ที่รองรับ

| เมนู | วิธีส่ง | Endpoint |
| --- | --- | --- |
| QR Code | POST JSON | /api/verify-slip/qr-code/info |
| Image File | POST multipart | /api/verify-slip/qr-image/info |
| Base64 | POST JSON | /api/verify-slip/qr-base64/info |
| Image Link | POST JSON | /api/verify-slip/qr-image-link/info |
| TrueMoney QR Code | POST JSON | /api/verify-slip/truemoney/qr-code |
| TrueMoney Image File | POST multipart | /api/verify-slip/truemoney/image |
| ข้อมูลสลิปเก่า | GET | /api/verify-slip/{referenceId} |
| ข้อมูลร้านค้า | GET | /api/account/info |
| สร้าง PromptPay QR | POST JSON | /api/qr-payment/generate-qr-code |
| สร้างลิงก์รูป PromptPay QR | POST JSON | /api/qr-payment/generate-qr-image-link |
| Queue API | POST JSON | /api/queue/verify-slip/qr-code |

- ตรวจรูปธนาคารและ TrueMoney ใช้ฟิลด์ `file` และ `payload` ที่เป็นข้อความ JSON ของเงื่อนไขโดยตรง รูป PNG/JPEG จำกัด 5 MB ในตัวอย่างนี้
- ตรวจ QR, Base64, ลิงก์รูป และ Queue ใช้ `payload.checkCondition` เมื่อมีเงื่อนไข ชื่อฟิลด์ภาพคือ `imageBase64` และ `imageUrl` ตามลำดับ
- TrueMoney ตรวจผู้รับด้วย `checkReceiver[].mobileNumber` จึงมีตัวเลือกเบอร์ผู้รับและเบอร์ไม่ตรงแทนชุดตรวจบัญชีธนาคาร
- Queue ตอบ 200202 พร้อม queueId เมื่อรับงาน ใน Test มีแท็บ Callback จำลองแยกต่างหาก ใน Live ผลตรวจสุดท้ายจะส่งไป Webhook ที่ตั้งกับร้าน ตัวอย่าง localhost ไม่ได้เปิดรับ Callback จริง
- HTTP 200 อาจมีผลตรวจไม่ผ่าน ตรวจค่า `code` และเงื่อนไขที่ส่งเสมอ 200200 ยืนยันเฉพาะเงื่อนไขที่ส่งไปตรวจ

## English quick start

Use Node.js 24 or newer. Run the local setup commands above from the repository root and open [the playground](http://127.0.0.1:3394). Test mode uses simulated receipts. Run `npm test` for offline checks. Live requests require a Connect URL and the matching REST or Queue key and may consume quota. Wait for your webhook callback before acting on queued jobs. Keep credentials and real receipts private.
