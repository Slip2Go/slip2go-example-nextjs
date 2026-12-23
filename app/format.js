export const meanings = {
  200: 'สร้างข้อมูล QR สำเร็จ',
  200000: 'พบสลิป · ยังไม่ได้ตรวจเงื่อนไข',
  200001: 'ดึงข้อมูลสำเร็จ',
  200200: 'ผ่านเงื่อนไขที่ส่งตรวจ',
  200202: 'รับเข้าคิวแล้ว · ยังไม่ได้ผลตรวจ',
  200401: 'บัญชีผู้รับไม่ตรง',
  200402: 'จำนวนเงินไม่ตรง',
  200403: 'วันที่หรือเวลาไม่ตรง',
  200404: 'ไม่พบสลิป',
  200406: 'ไม่รองรับ QR นี้',
  200500: 'ตรวจพบความผิดปกติ',
  200501: 'พบสลิปซ้ำ',
  200502: 'ธนาคารหรือ TrueMoney ขัดข้อง',
  401001: 'ตรวจสอบ Secret Key อีกครั้ง',
}
export const money = (n) =>
  Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' บาท'
export function account(person) {
  return [
    person?.account?.name,
    person?.bank?.name,
    person?.account?.mobileNumber || person?.account?.bank?.account,
  ]
    .filter(Boolean)
    .join(' · ')
}
export function date(value) {
  const d = new Date(value)
  return Number.isFinite(d.getTime())
    ? d.toLocaleString('th-TH', {
        timeZone: 'Asia/Bangkok',
        dateStyle: 'medium',
        timeStyle: 'medium',
      })
    : value
}
