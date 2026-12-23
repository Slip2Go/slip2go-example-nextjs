import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run, configuration } from '../src/handler.mjs'
import { demo, endpoints, liveOrigin } from '../lib/catalog.mjs'

const host = '127.0.0.1:3394'
const origin = 'http://' + host
const env = { SLIP2GO_REST_KEY: 'fixture-rest', SLIP2GO_QUEUE_KEY: 'fixture-queue' }
function request(values, headers = {}) {
  const form = new FormData()
  for (const [k, v] of Object.entries(values)) form.set(k, v)
  return new Request(origin + '/run', {
    method: 'POST',
    headers: { host, origin, 'x-playground': '1', ...headers },
    body: form,
  })
}

test('Only local forms run, and settings expose availability without secret values', async () => {
  const settings = configuration(new Request(origin + '/settings', { headers: { host } }), env)
  assert.deepEqual(await settings.json(), { origin: '', rest: true, queue: true })
  assert.equal(settings.headers.get('cache-control'), 'no-store')
  assert.equal((await run(request({}, { origin: 'https://example.invalid' }))).status, 403)
  assert.equal((await run(request({}, { 'x-playground': '0' }))).status, 403)
  assert.equal((await run(request({}, { host: 'example.invalid' }))).status, 403)
  assert.equal((await run(request({}, { 'content-length': '9000000' }))).status, 400)
  const sample = await run(
    request({ ...demo, mode: 'test', endpoint: 'qr', rule: 'amount', operator: 'eq' }),
    {
      delay: 0,
      env,
      send: () => assert.fail('No network in Test mode'),
    },
  )
  assert.equal((await sample.json()).response.code, '200200')
})

test('Route sends one request per API and preserves upstream errors with no secret in the response', async () => {
  let sent = 0
  for (const api of endpoints) {
    const input = {
      ...demo,
      mode: 'live',
      origin: liveOrigin,
      endpoint: api.id,
      rule: 'amount',
      operator: 'eq',
      qrCode: 'FIXTURE',
      imageBase64: 'aW1hZ2U=',
      imageUrl: 'https://example.invalid/fixture.png',
    }
    if (api.kind === 'file')
      input.file = new File([Buffer.from('89504e470d0a1a0a', 'hex')], 'demo.png', {
        type: 'image/png',
      })
    const res = await run(request(input), {
      env,
      delay: 0,
      send: async (url, opts) => {
        sent++
        assert.equal(url, liveOrigin + api.path.replace('{referenceId}', demo.referenceId))
        assert.equal(opts.method, api.method)
        assert.equal(
          opts.headers.Authorization,
          'Bearer ' + (api.id === 'queue' ? env.SLIP2GO_QUEUE_KEY : env.SLIP2GO_REST_KEY),
        )
        if (api.kind === 'file') assert.equal(opts.body.get('file').type, 'image/png')
        return Response.json({ code: '401001', extra: true }, { status: 401 })
      },
    })
    const json = await res.json()
    assert.equal(json.http, 401)
    assert.deepEqual(json.response, { code: '401001', extra: true })
    assert(!JSON.stringify(json).includes('fixture-rest'))
    assert(!JSON.stringify(json).includes('fixture-queue'))
  }
  assert.equal(sent, 11)
})
