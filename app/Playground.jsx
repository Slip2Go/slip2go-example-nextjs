'use client'

import { useEffect, useRef, useState } from 'react'
import { endpoints } from '../lib/catalog.mjs'
import { buildRequest, preview } from '../lib/request.mjs'
import Fields from './Fields'
import Output from './Output'
import { icons } from './icons'

const groups = [...new Set(endpoints.map((entry) => entry.group))]
const labels = {
  queue: 'ส่งเข้าคิว',
  promptpay: 'สร้าง PromptPay QR',
  'promptpay-link': 'สร้างลิงก์รูป QR',
}

export default function Playground() {
  const [mode, setMode] = useState('test')
  const [api, setApi] = useState(endpoints[0])
  const [rule, setRule] = useState('none')
  const [nameField, setNameField] = useState('accountNameTH')
  const [payType, setPayType] = useState('phone_number')
  const [revision, redraw] = useState(0)
  const [result, setResult] = useState({})
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState({})
  const form = useRef(null)
  const origin = useRef(null)
  const sending = useRef(false)
  const revisionId = useRef(0)
  const test = mode === 'test'
  const queue = api.id === 'queue'
  const configured = queue ? settings.queue : settings.rest

  useEffect(() => {
    fetch('/settings')
      .then((res) => res.json())
      .then((data) => {
        setSettings(data)
        if (origin.current && !origin.current.value) origin.current.value = data.origin || ''
      })
      .catch(() => setSettings({ error: 'อ่านการตั้งค่าจาก Next.js ไม่ได้' }))
  }, [])

  function choose(id, nextMode = mode) {
    if (sending.current) return
    setApi(endpoints.find((entry) => entry.id === id))
    if (nextMode === mode) setRule('none')
    setMode(nextMode)
    setNameField('accountNameTH')
    setPayType('phone_number')
    redraw((n) => n + 1)
  }

  useEffect(() => {
    const version = ++revisionId.current
    const data = new FormData(form.current)
    data.delete('key')
    buildRequest(data)
      .then((spec) => {
        if (version === revisionId.current) setResult({ request: preview(spec) })
      })
      .catch((error) => {
        if (version === revisionId.current) setResult({ note: error.message })
      })
  }, [mode, api, rule, nameField, payType, revision])

  async function submit(event) {
    event.preventDefault()
    if (sending.current) return
    const data = new FormData(form.current)
    sending.current = true
    ++revisionId.current
    setBusy(true)
    setResult({})
    const start = performance.now()
    try {
      await buildRequest(data)
      if (window.innerWidth < 900)
        document.getElementById('output').scrollIntoView({ block: 'start' })
      const response = await fetch('/run', {
        method: 'POST',
        headers: { 'X-Playground': '1' },
        body: data,
      })
      const value = await response.json()
      setResult({
        ...value,
        http: value.http || response.status,
        elapsed: performance.now() - start,
      })
    } catch (e) {
      setResult({
        error: e.name === 'Error' ? e.message : 'ส่งคำขอไม่ได้ กรุณาตรวจสอบประวัติก่อนส่งซ้ำ',
      })
    } finally {
      setBusy(false)
      sending.current = false
    }
  }

  return (
    <div id="playground" className={test ? '' : 'live'}>
      <header>
        <div className="wrap head">
          <div className="brand">
            <img src="/logo.svg" width="120" height="36" alt="Slip2Go" />
            <span>Next.js Playground</span>
          </div>
          <div id="modes" role="group" aria-label="โหมดเชื่อมต่อ">
            {['test', 'live'].map((key) => (
              <button
                key={key}
                data-mode={key}
                aria-pressed={mode === key}
                disabled={busy}
                onClick={() => {
                  if (mode !== key) choose(api.id, key)
                }}
              >
                <i />
                {key === 'test' ? 'Test' : 'Live'}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <div>
            <h1>ทดลองใช้ Slip2Go API</h1>
            <p id="notice">
              {test
                ? 'ใช้ข้อมูลจำลองในเครื่อง ไม่ใช้คีย์และไม่หักโควตา'
                : 'ส่งข้อมูลจริงผ่าน Next.js ไปยัง Slip2Go Connect การเรียก API อาจใช้โควตา'}
            </p>
          </div>
          <a id="docs" href={api.docs} target="_blank" rel="noopener noreferrer">
            เปิดคู่มือ API <span aria-hidden="true">↗</span>
          </a>
        </div>
        <form
          id="play"
          ref={form}
          autoComplete="off"
          method="post"
          onSubmit={submit}
          onInput={() => redraw((n) => n + 1)}
        >
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="endpoint" value={api.id} />
          <fieldset id="controls" disabled={busy}>
            <legend className="sr">ตั้งค่าคำขอ</legend>
            <div id="connection" hidden={test} key={mode}>
              <label>
                Slip2Go Connect URL
                <input
                  ref={origin}
                  type="url"
                  id="origin"
                  name="origin"
                  disabled={test}
                  required={!test}
                  autoComplete="off"
                  placeholder="https://connect.slip2go.com"
                  defaultValue={settings.origin || ''}
                />
              </label>
              <label>
                <span id="keyLabel">{queue ? 'Queue' : 'REST'} Secret Key</span>
                <input
                  key={String(queue)}
                  type="password"
                  id="key"
                  name="key"
                  disabled={test}
                  autoComplete="off"
                  placeholder={
                    configured ? 'ใช้คีย์จาก .env.local' : 'ใส่เฉพาะคีย์ ไม่ต้องเติม Bearer'
                  }
                  required={!test && !configured}
                />
              </label>
              <p id="connectionNote">
                {settings.error ||
                  'กรอก URL โดยไม่เติม /api ต่อท้าย หรือกำหนด URL และคีย์ใน .env.local ของเครื่องนี้'}
              </p>
            </div>
            <div className="workspace">
              <aside className="panel">
                <h2>
                  เลือก API <span className="count">{endpoints.length}</span>
                </h2>
                <nav aria-label="เลือก API" id="menu">
                  {groups.map((group) => (
                    <div key={group} className="menuGroup">
                      <h3>{group}</h3>
                      {endpoints
                        .filter((entry) => entry.group === group)
                        .map((entry) => (
                          <button
                            type="button"
                            key={entry.id}
                            data-api={entry.id}
                            aria-pressed={entry.id === api.id}
                            onClick={() => choose(entry.id)}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path
                                d={
                                  icons[entry.id] ||
                                  icons[entry.kind] ||
                                  icons[entry.id === 'promptpay' ? 'qr' : 'url']
                                }
                              />
                            </svg>
                            <span>{entry.label}</span>
                          </button>
                        ))}
                    </div>
                  ))}
                </nav>
                <label className="sr" htmlFor="mobileApi">
                  เลือก API
                </label>
                <select id="mobileApi" value={api.id} onChange={(e) => choose(e.target.value)}>
                  {groups.map((group) => (
                    <optgroup key={group} label={group}>
                      {endpoints
                        .filter((entry) => entry.group === group)
                        .map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.label}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </aside>
              <section id="request" className="panel">
                <div className="row">
                  <h2>ตั้งค่าคำขอ</h2>
                  <button
                    type="button"
                    id="reset"
                    onClick={() => {
                      form.current.reset()
                      choose(api.id)
                    }}
                  >
                    เริ่มใหม่
                  </button>
                </div>
                <div className="route">
                  <span id="method">{api.method}</span>
                  <code id="path">{api.path}</code>
                </div>
                <Fields
                  key={mode + api.id}
                  {...{ test, api, rule, setRule, nameField, setNameField, payType, setPayType }}
                />
                <div className="action">
                  <button type="submit" id="run" className={busy ? 'loading' : ''}>
                    <span id="actionText">
                      {busy
                        ? 'กำลังส่งคำขอ…'
                        : labels[api.id] || (api.verify ? 'ส่งตรวจสลิป' : 'ดึงข้อมูล')}
                    </span>
                    <span className="arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                  <p id="tip">
                    {test
                      ? api.verify
                        ? 'Test ใช้สลิปตัวอย่างเสมอ ไม่อ่านข้อมูลจากภาพจริง'
                        : 'ใช้ข้อมูลตัวอย่าง ไม่มีการทำรายการจริง'
                      : 'Live จะส่งคำขอจริงเมื่อกดปุ่ม'}
                  </p>
                </div>
              </section>
              <Output {...{ mode, api, busy, result }} />
            </div>
          </fieldset>
        </form>
        <footer>
          <span>Slip2Go · Next.js</span>
          <span>เก็บ Secret Key ไว้ที่เซิร์ฟเวอร์เสมอเมื่อนำไปใช้งานจริง</span>
        </footer>
      </main>
    </div>
  )
}
