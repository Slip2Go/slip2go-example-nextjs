import { test } from 'node:test'
import assert from 'node:assert/strict'
import { endpoints, demo, liveOrigin, optionsFor } from '../lib/catalog.mjs'
import { buildRequest, preview } from '../lib/request.mjs'
import { simulate } from '../src/test-mode.mjs'
import { live, settings } from '../src/live.mjs'

function makeForm(id, rule = 'none', changes = {}) {
  const form = new FormData()
  for (const [name, value] of Object.entries({
    ...demo,
    mode: 'test',
    endpoint: id,
    rule,
    operator: 'eq',
    used: 'yes',
    nameField: 'accountNameTH',
    receiverName: demo.accountNameTH,
    ...changes,
  }))
    form.set(name, value)
  return form
}
async function response(id, rule, changes) {
  const form = makeForm(id, rule, changes)
  return simulate(await buildRequest(form), form)
}

test('All 11 endpoints provide a suitable response and only Queue includes callback', async () => {
  assert.equal(new Set(endpoints.map((x) => x.id)).size, 11)
  for (const api of endpoints) {
    const value = await response(api.id)
    assert.equal(value.http, 200)
    assert.equal(
      value.response.code,
      api.id === 'queue' ? '200202' : api.verify ? '200000' : api.kind === 'pay' ? '200' : '200001',
    )
    if (api.id === 'queue') {
      assert.equal(value.callback.data.queueId, value.response.data.queueId)
      assert.equal(value.callback.code, '200000')
      assert.equal(value.callback.data.referenceId, undefined)
    } else assert.equal(value.callback, undefined)
  }
})

test('Every documented condition maps to a supported API and evaluates receipt data', async () => {
  for (const api of endpoints.filter((x) => x.verify)) {
    const cases = optionsFor(api)
    assert.equal(cases.length, api.wallet ? 6 : 9)
    for (const [rule] of cases) {
      const changes =
        rule === 'mismatch' ? { accountNumber: '0000009876', mobileNumber: '0800009876' } : {}
      const out = await response(api.id, rule, changes)
      const result = out.callback || out.response
      assert.equal(
        result.code,
        { none: '200000', duplicate: '200501', mismatch: '200401' }[rule] || '200200',
        api.id + ' ' + rule,
      )
    }
  }
})

test('Bank conditions select only the requested fields, account mismatch is data-driven', async () => {
  for (const [rule, keys] of Object.entries({
    number: ['accountNumber'],
    name: ['accountNameTH'],
    type: ['accountType'],
    all: ['accountNumber', 'accountNameTH', 'accountType'],
  })) {
    const spec = await buildRequest(makeForm('qr', rule))
    assert.deepEqual(Object.keys(spec.json.payload.checkCondition.checkReceiver[0]), keys)
  }
  for (const [rule, change] of [
    ['number', { accountNumber: '9876' }],
    ['type', { accountType: '01014' }],
    ['name', { receiverName: 'Other' }],
  ]) {
    assert.equal((await response('qr', rule, change)).response.code, '200401')
  }
  assert.equal((await response('qr', 'mismatch')).response.code, '200200')
  assert.equal(
    (await response('qr', 'name', { nameField: 'accountNameEN', receiverName: demo.accountNameEN }))
      .response.code,
    '200200',
  )
  assert.equal(
    (await response('wallet-file', 'mobile', { mobileNumber: '0800009876' })).response.code,
    '200401',
  )
  await assert.rejects(buildRequest(makeForm('wallet-qr', 'all')))
})

test('Amount, duplicate, Bangkok time and comparison operators', async () => {
  assert.equal((await response('qr', 'duplicate', { used: 'no' })).response.code, '200200')
  assert.equal((await response('qr', 'amount', { amount: '198.50' })).response.code, '200402')
  assert.equal(
    (await response('qr', 'amount', { amount: '198.50', operator: 'gte' })).response.code,
    '200200',
  )
  assert.equal(
    (await response('qr', 'amount', { amount: '200', operator: 'lte' })).response.code,
    '200200',
  )
  assert.equal(
    (await response('qr', 'date', { date: '2026-12-22T10:31', operator: 'gte' })).response.code,
    '200403',
  )
  assert.equal(
    (await response('qr', 'date', { date: '2026-12-22T10:31', operator: 'lte' })).response.code,
    '200200',
  )
  assert.equal(
    (await buildRequest(makeForm('image', 'date'))).rules.checkDate.date,
    '2026-12-22T03:30:00.000Z',
  )
  for (const amount of ['0', '-1', '1e3', '10.555'])
    await assert.rejects(buildRequest(makeForm('qr', 'amount', { amount })))
  await assert.rejects(buildRequest(makeForm('qr', 'date', { date: '2026-02-31T10:00' })))
})

test('Live generates real headers, methods and bodies for every endpoint, checked with an injected transport', async () => {
  const env = { SLIP2GO_REST_KEY: 'rest-test', SLIP2GO_QUEUE_KEY: 'queue-test' }
  for (const api of endpoints) {
    const form = makeForm(api.id, 'amount', {
      mode: 'live',
      origin: liveOrigin,
      qrCode: 'FIXTURE',
      imageUrl: 'https://example.invalid/test.png',
      imageBase64: 'aW1hZ2U=',
    })
    form.set(
      'file',
      new File([Buffer.from('89504e470d0a1a0a', 'hex')], 'test.png', { type: 'image/png' }),
    )
    const spec = await buildRequest(form)
    const out = await live(spec, form, env, async (url, init) => {
      assert.equal(url, liveOrigin + api.path.replace('{referenceId}', demo.referenceId))
      assert.equal(
        init.headers.Authorization,
        'Bearer ' + (api.id === 'queue' ? 'queue-test' : 'rest-test'),
      )
      assert.equal(init.method, api.method)
      assert.equal(init.redirect, 'error')
      if (api.method === 'GET') assert.equal(init.body, undefined)
      else if (api.kind === 'file') {
        assert(!init.headers['Content-Type'])
        assert.equal(init.body.get('file').type, 'image/png')
        assert.deepEqual(JSON.parse(init.body.get('payload')), {
          checkAmount: { type: 'eq', amount: '199.00' },
        })
      } else {
        const body = JSON.parse(init.body)
        if (api.kind === 'pay')
          assert.deepEqual(body, {
            promptPayCode: demo.promptPayCode,
            promptPayType: 'phone_number',
            accountName: demo.accountName,
            amount: demo.amount,
          })
        else {
          assert.equal(body.payload.checkCondition.checkAmount.type, 'eq')
          assert.ok(
            body.payload[{ qr: 'qrCode', url: 'imageUrl', base64: 'imageBase64' }[api.kind]],
          )
        }
      }
      return Response.json(
        { code: '401001', message: 'example', extra: { raw: true } },
        { status: 401 },
      )
    })
    assert.deepEqual(out, {
      http: 401,
      response: { code: '401001', message: 'example', extra: { raw: true } },
    })
    assert(!JSON.stringify(preview(spec)).includes('rest-test'))
  }
})

test('No conditions sends the bare image or QR', async () => {
  for (const id of ['image', 'wallet-file'])
    assert.equal((await buildRequest(makeForm(id))).multipart.has('payload'), false)
  for (const id of ['qr', 'wallet-qr', 'queue'])
    assert.deepEqual((await buildRequest(makeForm(id))).json, { payload: { qrCode: demo.qrCode } })
})

test('Reject invalid settings, missing keys and incorrect origins before sending', async () => {
  assert.throws(() => settings({ SLIP2GO_API_URL: 'https://not-allowed.invalid' }))
  const env = {}
  const form = makeForm('shop', 'none', { mode: 'live', origin: liveOrigin })
  const spec = await buildRequest(form)
  let calls = 0
  const send = () => {
    calls++
  }
  await assert.rejects(live(spec, form, env, send))
  for (const origin of [
    'http://connect.slip2go.com',
    'https://connect.slip2go.com.example.invalid',
    'https://connect.slip2go.com/api',
  ]) {
    form.set('origin', origin)
    form.set('key', 'localtest')
    await assert.rejects(live(spec, form, env, send))
  }
  assert.equal(calls, 0)
  await assert.rejects(buildRequest(makeForm('image', 'none', { mode: 'live' })))
  await assert.rejects(buildRequest(makeForm('history', 'none', { referenceId: '../' })))
})
