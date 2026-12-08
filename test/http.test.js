import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

test('health and unknown routes return JSON', async () => {
  const server = createApp().listen(0)
  try {
    const base = `http://127.0.0.1:${server.address().port}`
    const health = await fetch(`${base}/api/health`)
    assert.equal(health.status, 200)
    assert.deepEqual(await health.json(), { status: 'ok', service: 'careflow-api' })
    const missing = await fetch(`${base}/api/unknown`)
    assert.equal(missing.status, 404)
    assert.match((await missing.json()).error, /not found/)
    const invalidBooking = await fetch(`${base}/api/appointments`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    })
    assert.equal(invalidBooking.status, 401)
    assert.match((await invalidBooking.json()).error, /sign in/)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})
