import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-secret'

const { authenticate, requireRole, isBranchAllowed } = await import('../middleware/authRole.js')
const { requireStrings } = await import('../middleware/validate.js')

// minimal fake express response
const mockRes = () => {
    const res = { statusCode: 200, body: undefined }
    res.status = (c) => { res.statusCode = c; return res }
    res.json = (b) => { res.body = b; return res }
    return res
}

const run = (mw, req) => new Promise((resolve) => {
    const res = mockRes()
    let nextCalled = false
    const done = () => resolve({ res, nextCalled })
    const origJson = res.json
    res.json = (b) => { origJson(b); done(); return res }
    Promise.resolve(mw(req, res, () => { nextCalled = true; done() }))
})

test('authenticate rejects a request without a token', async () => {
    const { res, nextCalled } = await run(authenticate, { headers: {}, body: {} })
    assert.equal(res.statusCode, 401)
    assert.equal(nextCalled, false)
})

test('authenticate rejects an invalid token', async () => {
    const { res } = await run(authenticate, { headers: { token: 'garbage' }, body: {} })
    assert.equal(res.statusCode, 401)
})

test('authenticate rejects an expired token', async () => {
    const t = jwt.sign({ id: 'p1', role: 'patient' }, 'test-secret', { expiresIn: -10 })
    const { res } = await run(authenticate, { headers: { token: t }, body: {} })
    assert.equal(res.statusCode, 401)
})

test('authenticate rejects a token signed with another secret', async () => {
    const t = jwt.sign({ id: 'p1', role: 'patient' }, 'other-secret')
    const { res } = await run(authenticate, { headers: { token: t }, body: {} })
    assert.equal(res.statusCode, 401)
})

test('authenticate takes userId from the token, not from the client body', async () => {
    const t = jwt.sign({ id: 'real-user', role: 'patient' }, 'test-secret', { expiresIn: '1h' })
    const req = { headers: { token: t }, body: { userId: 'someone-else' } }
    const { nextCalled } = await run(authenticate, req)
    assert.equal(nextCalled, true)
    assert.equal(req.body.userId, 'real-user')
    assert.equal(req.user.role, 'patient')
})

test('authenticate sets docId only for doctors', async () => {
    const t = jwt.sign({ id: 'd1', role: 'doctor' }, 'test-secret', { expiresIn: '1h' })
    const req = { headers: { dtoken: t }, body: { docId: 'forged' } }
    await run(authenticate, req)
    assert.equal(req.body.docId, 'd1')

    const tp = jwt.sign({ id: 'p1', role: 'patient' }, 'test-secret', { expiresIn: '1h' })
    const req2 = { headers: { token: tp }, body: { docId: 'doctor-to-book' } }
    await run(authenticate, req2)
    assert.equal(req2.body.docId, 'doctor-to-book')
})

test('requireRole allows listed roles and blocks others', async () => {
    const mw = requireRole('admin')
    const ok = await run(mw, { user: { role: 'admin' } })
    assert.equal(ok.nextCalled, true)
    const no = await run(mw, { user: { role: 'patient' } })
    assert.equal(no.res.statusCode, 403)
    const anon = await run(mw, {})
    assert.equal(anon.res.statusCode, 401)
})

test('isBranchAllowed scopes receptionists to their branches', () => {
    const rec = { role: 'receptionist', branchIds: ['b1', 'b2'] }
    assert.equal(isBranchAllowed(rec, 'b1'), true)
    assert.equal(isBranchAllowed(rec, 'b3'), false)
    assert.equal(isBranchAllowed(rec, undefined), false)
    assert.equal(isBranchAllowed({ role: 'doctor' }, 'b3'), true)
})

test('requireStrings blocks NoSQL injection objects and missing fields', async () => {
    const mw = requireStrings('email', 'password')
    const bad = await run(mw, { body: { email: { $ne: null }, password: 'x' } })
    assert.equal(bad.res.statusCode, 400)
    const missing = await run(mw, { body: { email: 'a@b.c' } })
    assert.equal(missing.res.statusCode, 400)
    const long = await run(mw, { body: { email: 'a@b.c', password: 'x'.repeat(201) } })
    assert.equal(long.res.statusCode, 400)
    const ok = await run(mw, { body: { email: 'a@b.c', password: 'secret' } })
    assert.equal(ok.nextCalled, true)
})
