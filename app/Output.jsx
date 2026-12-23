import { useRef, useState } from 'react'
import { meanings, account, date, money } from './format'

function CodePanel({ tabs }) {
  const [tab, setTab] = useState(Object.keys(tabs)[0])
  const [label, setLabel] = useState('คัดลอก')
  const code = useRef(null)
  const text = JSON.stringify(tabs[tab], null, 2)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setLabel('คัดลอกแล้ว')
      setTimeout(() => setLabel('คัดลอก'), 1600)
    } catch {
      window.getSelection().selectAllChildren(code.current)
      setLabel('กด Ctrl+C')
    }
  }
  const tokens = text.split(/("(?:\\.|[^"\\\n])*"|\b(?:true|false|null|\d+(?:\.\d+)?)\b)/g)
  return (
    <div id="codePanel">
      <div className="toolbar">
        <div id="tabs">
          {Object.keys(tabs).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={tab === name}
              onClick={() => {
                setTab(name)
                setLabel('คัดลอก')
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <button id="copy" type="button" onClick={copy}>
          {label}
        </button>
      </div>
      <pre key={tab} ref={code} id="json" tabIndex={0} aria-label="JSON">
        {tokens.map((token, i) =>
          i % 2 ? (
            <span
              key={i}
              className={
                !token.startsWith('"') ? 'number' : tokens[i + 1]?.startsWith(':') ? 'key' : 'value'
              }
            >
              {token}
            </span>
          ) : (
            token
          ),
        )}
      </pre>
    </div>
  )
}

export default function Output({ mode, api, busy, result }) {
  const { response, callback, request, http, error, note, elapsed } = result
  const code = String(response?.code ?? '')
  const data = response?.data || {}
  const hasResponse = response !== undefined
  const success =
    http >= 200 && http < 300 && ['200', '200000', '200001', '200200', '200202'].includes(code)
  let status = 'info',
    title = 'รอข้อมูลคำขอ',
    detail = note
  const tabs = {}
  if (busy) {
    status = 'pending'
    title = mode === 'test' ? 'กำลังจำลองการส่งไปยัง Slip2Go' : 'กำลังส่งคำขอไปยัง Slip2Go'
    detail = api.label
  } else if (error) {
    status = 'bad'
    title = 'ส่งคำขอไม่สำเร็จ'
    detail = error
  } else if (hasResponse) {
    status = !success ? 'bad' : code === '200202' ? 'queue' : 'ok'
    title = meanings[code] || (success ? 'สำเร็จ' : 'ตรวจสอบผลตอบกลับ')
    const message =
      code === '200202'
        ? callback
          ? 'เลือกแท็บ Callback เพื่อดูผลตรวจจำลอง'
          : 'ผลจริงส่งไปยัง Webhook ที่ตั้งไว้ในระบบ'
        : response?.message
    detail = [code, typeof message === 'string' ? message : ''].filter(Boolean).join(' · ')
    tabs.Response = response
    if (callback) tabs.Callback = callback
  } else if (request) {
    title = 'พร้อมส่งคำขอ'
    detail = 'ตรวจข้อมูลด้านล่าง แล้วกดส่งเพื่อดูผลสรุปและ JSON ที่ได้รับ'
  }
  if (!busy && request) tabs.Request = request
  const rows = [
    ['จำนวนเงิน', data.amount != null && money(data.amount)],
    ['วันที่โอน (ไทย)', data.dateTime && date(data.dateTime)],
    ['ผู้โอน', account(data.sender)],
    ['ผู้รับ', account(data.receiver) || data.accountName],
    ['รหัสธุรกรรม', data.transRef || data.transactionId],
    ['รหัสอ้างอิง', data.referenceId],
    ['รหัสคิว', data.queueId],
    ['ชื่อร้าน', data.shopName],
    ['แพ็กเกจ', data.package],
    ['วันหมดอายุ', data.packageExpiredDate && date(data.packageExpiredDate)],
    ['โทเคนคงเหลือ', data.tokenRemaining],
    ['โควตา QR คงเหลือ', data.quotaQrRemaining],
    ['เครดิตคงเหลือ', data.creditRemaining],
    ['ข้อความ QR', data.qrCode],
    ['ลิงก์ภาพ QR', data.qrImageLink],
    [
      'หมายเหตุ',
      api.kind === 'pay' &&
        success &&
        (mode === 'test'
          ? 'ข้อมูลจำลอง ใช้ชำระเงินจริงไม่ได้'
          : 'สร้าง QR แล้ว ยังไม่ได้ยืนยันการชำระ'),
    ],
    ['ผล Callback จำลอง', callback && callback.code + ' · ' + meanings[callback.code]],
  ]
  return (
    <section className="panel" id="output" aria-busy={busy} aria-label="ผลลัพธ์">
      <div className="row">
        <h2>ผลลัพธ์</h2>
        <span id="source">{mode === 'test' ? 'Test' : 'Live'}</span>
        <span id="timing">
          {http && !busy ? 'HTTP ' + http + ' · ' + (elapsed / 1000).toFixed(2) + ' วินาที' : ''}
        </span>
      </div>
      <div id="status" role="status" aria-live="polite" className={status}>
        <span className="mark" aria-hidden="true">
          {{ info: '→', pending: '', ok: '✓', bad: '!', queue: '…' }[status]}
        </span>
        <div>
          <b>{title}</b>
          <p>{detail}</p>
        </div>
      </div>
      <div id="summary">
        {!busy &&
          hasResponse &&
          rows.map(([label, value]) =>
            value === 0 || value ? (
              <div key={label} className="pair">
                <span>{label}</span>
                <b>{String(value)}</b>
              </div>
            ) : null,
          )}
      </div>
      {Object.keys(tabs).length > 0 && <CodePanel key={Object.keys(tabs).join()} tabs={tabs} />}
    </section>
  )
}
