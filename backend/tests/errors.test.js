import test from 'node:test'
import assert from 'node:assert/strict'
import { errorToResponse, sendError } from '../utils/httpError.js'
import { errorHandler, notFound } from '../middleware/errorHandler.js'

const mockRes = () => {
    const res = {}
    res.status = (c) => { res.statusCode = c; return res }
    res.json = (b) => { res.body = b; return res }
    return res
}

test('unknown errors become a generic 500 and never leak the real message', () => {
    const res = mockRes()
    const origError = console.error
    console.error = () => {}
    sendError(res, new Error('connect ECONNREFUSED 10.0.0.5:27017 secret-host'))
    console.error = origError
    assert.equal(res.statusCode, 500)
    assert.equal(res.body.success, false)
    assert.ok(!JSON.stringify(res.body).includes('secret-host'))
})

test('mongoose style errors map to 400 / 409', () => {
    assert.equal(errorToResponse({ name: 'CastError' }).status, 400)
    assert.equal(errorToResponse({ name: 'ValidationError' }).status, 400)
    assert.equal(errorToResponse({ code: 11000 }).status, 409)
})

test('error handler: bad JSON gives 400, upload error gives 400, other gives generic 500', () => {
    const origError = console.error
    console.error = () => {}
    let res = mockRes()
    errorHandler({ type: 'entity.parse.failed' }, {}, res, () => {})
    assert.equal(res.statusCode, 400)
    res = mockRes()
    errorHandler(new Error('Only JPG, PNG or WEBP images are allowed'), {}, res, () => {})
    assert.equal(res.statusCode, 400)
    res = mockRes()
    errorHandler(new Error('boom internal detail'), {}, res, () => {})
    assert.equal(res.statusCode, 500)
    assert.ok(!res.body.message.includes('boom'))
    console.error = origError
})

test('notFound returns 404', () => {
    const res = mockRes()
    notFound({}, res)
    assert.equal(res.statusCode, 404)
})
