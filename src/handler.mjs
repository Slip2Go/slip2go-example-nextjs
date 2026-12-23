import { setTimeout as wait } from 'node:timers/promises'
import { buildRequest, preview, Invalid } from '../lib/request.mjs'
import { simulate } from './test-mode.mjs'
import { live, settings } from './live.mjs'

const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })

function isLocal(request) {
  const host = request.headers.get('host')
  return (
    ['127.0.0.1:3394', 'localhost:3394'].includes(host) &&
    (request.method === 'GET' ||
      (request.headers.get('origin') === 'http://' + host &&
        request.headers.get('x-playground') === '1'))
  )
}

export function configuration(request, env = process.env) {
  if (!isLocal(request)) return json({ error: 'Local only' }, 403)
  try {
    return json(settings(env))
  } catch {
    return json({ error: 'ตรวจสอบ SLIP2GO_API_URL ใน .env.local' }, 400)
  }
}

async function readForm(request) {
  const type = request.headers.get('content-type') || ''
  if (!request.body || !type.startsWith('multipart/form-data;'))
    throw new Invalid('ข้อมูลคำขอไม่ถูกต้อง')
  const max = 8 * 1024 * 1024
  if (Number(request.headers.get('content-length')) > max) throw new Invalid('ข้อมูลใหญ่เกิน 8 MB')
  const parts = []
  let size = 0
  for await (const part of request.body) {
    size += part.byteLength
    if (size > max) throw new Invalid('ข้อมูลใหญ่เกิน 8 MB')
    parts.push(part)
  }
  try {
    return await new Response(new Blob(parts), { headers: { 'Content-Type': type } }).formData()
  } catch {
    throw new Invalid('อ่านฟอร์มไม่ได้ กรุณาตรวจสอบข้อมูล')
  }
}

// The browser supplies form fields. Only this server-side handler can call Connect.
export async function run(request, { env = process.env, send = fetch, delay } = {}) {
  if (!isLocal(request)) return json({ error: 'Local only' }, 403)
  try {
    const form = await readForm(request)
    const spec = await buildRequest(form)
    const start = performance.now()
    const test = spec.mode === 'test'
    const result = test ? simulate(spec, form) : await live(spec, form, env, send)
    const minimum = delay ?? (test ? 1000 + Math.floor(Math.random() * 1800) : 1000)
    const remaining = minimum - (performance.now() - start)
    if (remaining > 0) await wait(remaining)
    return json({ mode: spec.mode, request: preview(spec), ...result })
  } catch (error) {
    if (error instanceof Invalid) return json({ error: error.message }, 400)
    return json(
      {
        error:
          error.name === 'TimeoutError'
            ? 'รอเกิน 45 วินาที กรุณาตรวจสอบประวัติก่อนส่งซ้ำ'
            : 'เชื่อมต่อไม่ได้ กรุณาตรวจสอบการเชื่อมต่อและประวัติก่อนส่งซ้ำ',
      },
      502,
    )
  }
}
