import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCorsOptions, getAllowedOrigins } from '../config/cors.js'

const check = (opts, origin) => new Promise((resolve) => opts.origin(origin, (err, ok) => resolve(ok)))

test('defaults to local dev origins when CORS_ORIGINS is empty', () => {
    assert.ok(getAllowedOrigins('').includes('http://localhost:5173'))
})

test('only listed origins are allowed', async () => {
    const opts = buildCorsOptions('https://clinic.example.com/, https://admin.example.com')
    assert.equal(await check(opts, 'https://clinic.example.com'), true)
    assert.equal(await check(opts, 'https://admin.example.com'), true)
    assert.equal(await check(opts, 'https://evil.example.com'), false)
})

test('requests without an Origin header are allowed (curl, webhooks)', async () => {
    const opts = buildCorsOptions('https://clinic.example.com')
    assert.equal(await check(opts, undefined), true)
})
