import { comparison, demo, optionsFor, payTypes } from '../lib/catalog.mjs'
import banks from '../lib/banks.json'

function Select({ label, name, choices, ...props }) {
  return (
    <label>
      {label}
      <select id={name} name={name} required {...props}>
        {choices.map(([value, title]) => (
          <option key={value} value={value}>
            {title}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function Fields({
  api,
  test,
  rule,
  setRule,
  nameField,
  setNameField,
  payType,
  setPayType,
}) {
  function field(label, name, type = 'text', example = demo[name], props = {}) {
    const common = {
      id: name,
      name,
      autoComplete: 'off',
      spellCheck: false,
      required: true,
      defaultValue: test ? example : '',
      ...props,
    }
    return (
      <label key={name}>
        {label}
        {type === 'textarea' ? <textarea {...common} /> : <input type={type} {...common} />}
      </label>
    )
  }

  const mismatch = rule === 'mismatch'
  const all = rule === 'all' || mismatch
  const number = {
    phone_number: '0800001234',
    citizen_id: '0000000000000',
    e_wallet: '000000000000000',
  }
  return (
    <>
      <div id="fields">
        {api.kind === 'qr' &&
          field('ข้อความ QR Code บนสลิป', 'qrCode', 'textarea', demo.qrCode, {
            placeholder: 'วางข้อความที่อ่านได้จาก QR บนสลิป',
          })}
        {api.kind === 'file' && (
          <>
            <label>
              ไฟล์รูปสลิป
              <input
                id="file"
                type="file"
                name="file"
                accept="image/png,image/jpeg"
                required={!test}
              />
            </label>
            <small>PNG หรือ JPEG ไม่เกิน 5 MB{test && ' · เว้นว่างเพื่อใช้ demo-slip.png'}</small>
          </>
        )}
        {api.kind === 'base64' &&
          field('รูปสลิปในรูปแบบ Base64', 'imageBase64', 'textarea', demo.imageBase64, {
            placeholder: 'data:image/png;base64,…',
          })}
        {api.kind === 'url' &&
          field('ลิงก์ภาพสลิป', 'imageUrl', 'url', demo.imageUrl, { placeholder: 'https://…' })}
        {api.kind === 'history' && field('รหัสอ้างอิงสลิป (referenceId)', 'referenceId')}
        {api.kind === 'shop' && (
          <small>
            ดึงข้อมูลร้านค้า แพ็กเกจ และโควตาคงเหลือ คำขอ GET นี้ไม่ต้องส่งข้อมูลเพิ่มเติม
          </small>
        )}
        {api.kind === 'pay' && (
          <>
            <Select
              label="ประเภทพร้อมเพย์"
              name="promptPayType"
              choices={payTypes}
              value={payType}
              onChange={(e) => setPayType(e.target.value)}
            />
            <div key={payType}>
              {field('หมายเลขพร้อมเพย์', 'promptPayCode', 'tel', number[payType])}
            </div>
            {field('ชื่อบัญชี', 'accountName')}
            {field('จำนวนเงิน (บาท)', 'amount', 'text', demo.amount, { inputMode: 'decimal' })}
          </>
        )}
        {api.verify && (
          <Select
            label="เงื่อนไขการตรวจ"
            name="rule"
            choices={optionsFor(api)}
            value={rule}
            onChange={(e) => setRule(e.target.value)}
          />
        )}
      </div>
      <div id="condition" key={rule}>
        {api.verify && (
          <>
            {rule === 'duplicate' && test && (
              <Select
                label="สถานการณ์จำลอง"
                name="used"
                choices={[
                  ['yes', 'สลิปนี้เคยใช้แล้ว'],
                  ['no', 'สลิปนี้ยังไม่เคยใช้'],
                ]}
              />
            )}
            {(rule === 'date' || rule === 'amount') && (
              <>
                <Select label="ตัวเปรียบเทียบ" name="operator" choices={comparison} />
                {rule === 'date'
                  ? field('วันที่และเวลาโอน (เวลาไทย)', 'date', 'datetime-local', demo.date, {
                      step: 1,
                    })
                  : field('ยอดที่ต้องการตรวจ (บาท)', 'amount', 'text', demo.amount, {
                      inputMode: 'decimal',
                    })}
              </>
            )}
            {api.wallet ? (
              (rule === 'mobile' || mismatch) &&
              field(
                'เบอร์มือถือผู้รับ',
                'mobileNumber',
                'tel',
                mismatch ? '0800009876' : demo.mobileNumber,
              )
            ) : (
              <>
                {(all || rule === 'number') &&
                  field(
                    'เลขบัญชีผู้รับ',
                    'accountNumber',
                    'text',
                    mismatch ? '0000009876' : demo.accountNumber,
                  )}
                {(all || rule === 'name') && (
                  <>
                    <Select
                      label="ภาษาของชื่อบัญชี"
                      name="nameField"
                      choices={[
                        ['accountNameTH', 'ชื่อภาษาไทย'],
                        ['accountNameEN', 'ชื่อภาษาอังกฤษ'],
                      ]}
                      value={nameField}
                      onChange={(e) => setNameField(e.target.value)}
                    />
                    <div key={nameField}>
                      {field('ชื่อบัญชีผู้รับ', 'receiverName', 'text', demo[nameField])}
                    </div>
                  </>
                )}
                {(all || rule === 'type') && (
                  <Select
                    label="ประเภทบัญชีผู้รับ"
                    name="accountType"
                    defaultValue={test ? demo.accountType : ''}
                    choices={[
                      ...(!test ? [['', 'เลือกประเภทบัญชี']] : []),
                      ...banks.map(([id, title]) => [id, id + ' · ' + title]),
                    ]}
                  />
                )}
              </>
            )}
            {mismatch && (
              <small>
                {test
                  ? 'ลองแก้เลขผู้รับให้ตรงกับสลิปตัวอย่างแล้วส่งอีกครั้ง'
                  : 'ระบุข้อมูลผู้รับที่ต้องการเปรียบเทียบ ผลขึ้นอยู่กับข้อมูลที่ Slip2Go ตรวจพบ'}
              </small>
            )}
          </>
        )}
      </div>
      <div id="sample" hidden={!test || !api.verify}>
        <b>สลิปตัวอย่าง · 199.00 บาท</b>
        <p>22 ธ.ค. 2569 · 10:30 น.</p>
        <p>{api.wallet ? 'TrueMoney · 0800001234' : 'ร้านตัวอย่าง · กสิกรไทย · 0000001234'}</p>
      </div>
    </>
  )
}
