import assert from 'node:assert/strict'
import test from 'node:test'
import chat from '../api/chat.js'
import health from '../api/health.js'

function response() {
  return {
    headers: {},
    setHeader(key, value) { this.headers[key] = value },
    status(code) { this.statusCode = code; return this },
    json(value) { this.body = value },
  }
}

test.beforeEach(t => {
  const previous = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'offline-test'
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previous
  })
  t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected model call'))
})

test('a missing key disables chat and appears in the health check', async () => {
  delete process.env.GEMINI_API_KEY
  const status = response()
  health({ method: 'GET' }, status)
  assert.equal(status.body.keySet, false)
  const res = response()
  await chat({ method: 'POST', body: { message: 'Hours?' } }, res)
  assert.equal(res.statusCode, 500)
})

test('chat accepts only POST and rejects invalid inputs before contacting Gemini', async () => {
  const res = response()
  await chat({ method: 'GET' }, res)
  assert.equal(res.statusCode, 405)
  assert.equal(res.headers.Allow, 'POST')

  for (const body of [undefined, { message: '  ' }, { message: 'x'.repeat(2001) },
    { message: 'Hours?', history: 'wrong type' }]) {
    const rejected = response()
    await chat({ method: 'POST', body }, rejected)
    assert.equal(rejected.statusCode, 400)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('a Thai follow-up keeps the last 20 messages in order and returns only the reply', async () => {
  const history = Array.from({ length: 24 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'model',
    parts: [{ text: String(i) }],
  }))
  const message = 'แล้ววันเสาร์ล่ะ'
  const reply = 'วันเสาร์เปิดเก้าโมง'
  fetch.mock.mockImplementation(async () => Response.json({
    candidates: [{ content: { role: 'model', parts: [{ text: reply }] } }],
  }))

  const res = response()
  await chat({ method: 'POST', body: { history, message } }, res)
  assert.equal(res.statusCode, 200)
  assert.deepEqual(res.body, { reply })
  assert.equal(fetch.mock.callCount(), 1)
  const request = JSON.parse(fetch.mock.calls[0].arguments[1].body)
  assert.deepEqual(request.contents, [
    ...history.slice(-20),
    { role: 'user', parts: [{ text: message }] },
  ])
})
