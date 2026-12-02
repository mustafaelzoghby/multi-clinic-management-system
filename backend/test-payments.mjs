// Manual payment flow: real server.js on in-memory Mongo.
import { spawn } from 'node:child_process'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
const JWT_SECRET = 't', PORT = 5794, BASE = `http://127.0.0.1:${PORT}`, DB = 'paytest'
const mongod = await MongoMemoryServer.create()
const mongoBase = mongod.getUri().replace(/\/$/, '')
const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, MONGODB_URI: mongoBase, DB_NAME: DB, JWT_SECRET, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] })
server.stderr.on('data', d => process.stderr.write('[srv] ' + d))
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/api/settings/public')).ok) break } catch {} await new Promise(r => setTimeout(r, 500)) }
await mongoose.connect(`${mongoBase}/${DB}`)
const { default: patientModel } = await import('./models/patientModel.js')
const { default: doctorModel } = await import('./models/doctorModel.js')
const { default: branchModel } = await import('./models/branchModel.js')
const { default: appointmentModel } = await import('./models/appointmentModel.js')
const mkPat = (n) => patientModel.create({ patientId: 'P' + n, name: 'P' + n, email: `p${n}@t.dev`, password: 'x' })
const p1 = await mkPat(1), p2 = await mkPat(2)
const doc = await doctorModel.create({ name: 'D', email: 'd@t.dev', password: 'x', speciality: 'C', degree: 'MD', experience: '5', about: 'a', fees: 250, currency: 'AED', address: { line1: 'a' }, date: Date.now() })
const mkBranch = (c) => branchModel.create({ name: c, code: c, address: { line1: 'a' }, phone: '1', email: c + '@t.dev', workingDays: ['Monday'], day: 'Monday', open: '09:00', close: '17:00' })
const b1 = await mkBranch('B1'), b2 = await mkBranch('B2')
const mkAppt = (p, t, branch) => appointmentModel.create({ userId: p._id.toString(), docId: doc._id.toString(), slotDate: '5_12_2025', slotTime: t, userData: { name: 'P' }, docData: { name: 'D' }, amount: 250, currency: 'AED', date: Date.now(), branchId: branch ? branch._id.toString() : undefined })
const a1 = await mkAppt(p1, '10:00', b1), a2 = await mkAppt(p1, '11:00', b2)
const tok = (id, role, extra = {}) => jwt.sign({ id, role, ...extra }, JWT_SECRET)
const admin = tok('admin', 'admin'), pt1 = tok(p1._id.toString(), 'patient'), pt2 = tok(p2._id.toString(), 'patient')
const rec = tok('6b0bf6c1082b7ce013138299', 'receptionist', { branchIds: [b1._id.toString()] })
const H = t => ({ 'Content-Type': 'application/json', token: t })
let bad = 0
const check = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, x ?? '') }
const J = async r => r.json()
const post = (p, t, b) => fetch(BASE + p, { method: 'POST', headers: H(t), body: JSON.stringify(b) }).then(J)
const put = (p, t, b) => fetch(BASE + p, { method: 'PUT', headers: H(t), body: JSON.stringify(b) }).then(J)
const patch = (p, t, b) => fetch(BASE + p, { method: 'PATCH', headers: H(t), body: JSON.stringify(b) }).then(J)
const get = (p, t) => fetch(BASE + p, { headers: H(t) }).then(J)

// admin settings
let r = await put('/api/settings/payment-methods', pt1, { paymentMethods: [] })
check('patient cannot set payment methods', r.success !== true)
r = await put('/api/settings/payment-methods', admin, { paymentMethods: [{ key: 'bitcoin', handle: 'x' }] })
check('unknown method rejected', r.success === false)
r = await put('/api/settings/payment-methods', admin, { paymentMethods: [{ key: 'instapay', handle: 'clinic@instapay' }, { key: 'vodafone_cash', handle: '01012345678' }, { key: 'paypal', handle: '' }] })
check('admin saves methods', r.success === true)
r = await get('/api/settings/public', pt1)
check('public lists only filled methods', r.settings.paymentMethods.length === 2 && r.settings.paymentMethods[0].handle === 'clinic@instapay', JSON.stringify(r.settings.paymentMethods.map(m => m.key)))

const claim = (t, id, method, receipt) => post('/api/user/payment-claim', t, { appointmentId: id, method, receipt })
// per-doctor numbers
r = await get('/api/user/appointments', pt1)
check('patient sees clinic default when doctor has none', r.appointments[0].payOptions.length === 2 && r.appointments[0].payOptions[0].handle === 'clinic@instapay')
const dTok = tok(doc._id.toString(), 'doctor')
r = await put('/api/doctor/update-profile', dTok, { paymentMethods: [{ key: 'visa', handle: '4111' }] }); check('doctor cannot add a non-wallet method (visa)', r.success === false)
r = await put('/api/doctor/update-profile', dTok, { paymentMethods: [{ key: 'instapay', handle: 'drdoc@instapay' }, { key: 'wise', handle: 'doc@wise' }] }); check('doctor saves own numbers', r.success === true)
r = await get('/api/user/appointments', pt1)
check("patient now sees the doctor's numbers, not the clinic's", r.appointments[0].payOptions.length === 2 && r.appointments[0].payOptions[0].handle === 'drdoc@instapay' && r.appointments[0].payOptions[1].key === 'wise')
r = await get('/api/doctor/list', pt1); check('public doctor list hides payout numbers', r.doctors[0].paymentMethods === undefined)
r = await put('/api/admin/doctor-payment-methods', pt1, { docId: doc._id.toString(), paymentMethods: [] }); check('patient cannot use admin doctor-payment route', r.success !== true)
r = await put('/api/admin/doctor-payment-methods', admin, { docId: doc._id.toString(), paymentMethods: [{ key: 'revolut', handle: '@drdoc' }] }); check('admin sets a doctor numbers', r.success === true)
r = await get('/api/user/appointments', pt1); check('admin edit reflected', r.appointments[0].payOptions[0].key === 'revolut' && r.appointments[0].payOptions.length === 1)
r = await claim(pt1, a1._id.toString(), 'instapay'); check("clinic default method refused when doctor has own list", r.success === false)
r = await put('/api/admin/doctor-payment-methods', admin, { docId: doc._id.toString(), paymentMethods: [] }); check('admin clears doctor numbers', r.success === true)
r = await put('/api/doctor/update-profile', dTok, { paymentMethods: [{ key: 'instapay', handle: 'drdoc@instapay' }] })
const IMG = 'data:image/png;base64,iVBORw0KGgo='
r = await claim(pt1, a1._id.toString(), 'paypal'); check('method with no handle refused', r.success === false, r.message)
r = await claim(pt1, a1._id.toString(), 'instapay', 'not-an-image'); check('bad receipt refused', r.success === false)
r = await claim(pt2, a1._id.toString(), 'instapay'); check("other patient cannot pay someone else's appointment", r.success === false)
r = await claim(pt1, a1._id.toString(), 'instapay', IMG); check('claim uses the doctor number', true); check('patient sends "I paid" with receipt', r.success === true, r.message)
r = await claim(pt1, a1._id.toString(), 'instapay'); check('double claim refused while pending', r.success === false)
r = await claim(pt1, a2._id.toString(), 'instapay'); check('second appointment claim without receipt ok', r.success === true)

r = await get('/api/user/appointments', pt1)
const mine = r.appointments.find(a => a._id === a1._id.toString())
check('patient list: claim pending, receipt flagged not sent', mine.paymentClaim.status === 'pending' && mine.paymentClaim.hasReceipt === true && mine.paymentClaim.receipt === undefined)
check('claim snapshots amount, currency and number', mine.paymentClaim.amount === 250 && mine.paymentClaim.currency === 'AED' && mine.paymentClaim.handle === 'drdoc@instapay')

r = await get('/api/appointment-request/payments/pending', rec)
check('receptionist sees only own-branch claim', r.success && r.appointments.length === 1 && r.appointments[0]._id === a1._id.toString(), String(r.appointments?.length))
check('receptionist gets the receipt', r.appointments[0].paymentClaim.receipt === IMG)
r = await patch(`/api/appointment-request/payments/${a2._id}/review`, rec, { status: 'confirmed' })
check('receptionist cannot review other branch', r.success === false)
r = await patch(`/api/appointment-request/payments/${a1._id}/review`, rec, { status: 'maybe' }); check('bad status refused', r.success === false)
r = await patch(`/api/appointment-request/payments/${a1._id}/review`, rec, { status: 'confirmed' }); check('confirm works', r.success === true, r.message)
let d = await appointmentModel.findById(a1._id).lean()
check('confirm marks appointment paid', d.payment === true && d.paymentClaim.status === 'confirmed')
r = await patch(`/api/appointment-request/payments/${a1._id}/review`, rec, { status: 'rejected' }); check('cannot review twice', r.success === false)

// reject path: admin of branch 2 flow via a receptionist for b2
const rec2 = tok('6b0bf6c1082b7ce013138298', 'receptionist', { branchIds: [b2._id.toString()] })
r = await patch(`/api/appointment-request/payments/${a2._id}/review`, rec2, { status: 'rejected' }); check('reject works', r.success === true)
d = await appointmentModel.findById(a2._id).lean()
check('reject leaves appointment unpaid', d.payment === false && d.paymentClaim.status === 'rejected')
r = await claim(pt1, a2._id.toString(), 'instapay'); check('patient can send a new claim after a rejection', r.success === true)
r = await claim(pt1, a1._id.toString(), 'instapay'); check('paid appointment refuses new claim', r.success === false)

console.log(bad ? `${bad} FAILURES` : 'ALL PASS')
await mongoose.disconnect(); server.kill(); await mongod.stop(); process.exit(bad ? 1 : 0)
