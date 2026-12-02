// End-to-end check for per-appointment currency snapshot.
// Real server.js + real routes, against an in-memory MongoDB. Seeds:
//   - one OLD appointment with NO currency field (pre-feature record)
// then exercises both creation paths with two different currencies.
import { spawn } from 'node:child_process'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

const JWT_SECRET = 'test-secret'
const PORT = 5791
const BASE = `http://127.0.0.1:${PORT}`

const mongod = await MongoMemoryServer.create()
const mongoBase = mongod.getUri().replace(/\/$/, '') // server appends /DB_NAME itself
const DB_NAME = 'currencytest'

const server = spawn(process.execPath, ['server.js'], {
    env: {
        ...process.env,
        MONGODB_URI: mongoBase,
        DB_NAME,
        JWT_SECRET,
        PORT: String(PORT),
        NODE_ENV: 'test',
        FRONTEND_URL: 'http://127.0.0.1:3000',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
})
server.stderr.on('data', d => process.stderr.write('[srv] ' + d))

// wait for the server
const waitUp = async () => {
    for (let i = 0; i < 60; i++) {
        try { const r = await fetch(BASE + '/api/settings/public'); if (r.ok) return } catch {}
        await new Promise(r => setTimeout(r, 500))
    }
    throw new Error('server did not start')
}
await waitUp()

// seed via mongoose on the same database
await mongoose.connect(`${mongoBase}/${DB_NAME}`)
const { default: patientModel } = await import('./models/patientModel.js')
const { default: doctorModel } = await import('./models/doctorModel.js')
const { default: branchModel } = await import('./models/branchModel.js')
const { default: appointmentModel } = await import('./models/appointmentModel.js')

const patient = await patientModel.create({
    patientId: 'P-TEST-1', name: 'Test Patient', email: 'p@test.dev', password: 'x',
})
const doctor = await doctorModel.create({
    name: 'Dr Test', email: 'd@test.dev', password: 'x', speciality: 'Cardiology',
    degree: 'MD', experience: '5y', about: 'about', fees: 250,
    address: { line1: 'a' }, date: Date.now(),
})
const branch = await branchModel.create({
    name: 'Main', code: 'MAIN', address: { line1: 'a' }, phone: '1', email: 'b@test.dev',
    workingDays: ['Monday'], day: 'Monday', open: '09:00', close: '17:00',
})

// OLD record, created before the currency field existed: insert raw, no currency key
await appointmentModel.collection.insertOne({
    userId: patient._id.toString(), docId: doctor._id.toString(),
    slotDate: '1_11_2025', slotTime: '09:00',
    userData: { name: 'Test Patient' }, docData: { name: 'Dr Test' },
    amount: 700, date: Date.now() - 86400000,
    cancelled: false, payment: false, isCompleted: true,
})

const adminTok = jwt.sign({ id: 'admin', role: 'admin' }, JWT_SECRET)
const patientTok = jwt.sign({ id: patient._id.toString(), role: 'patient' }, JWT_SECRET)
const recTok = jwt.sign({ id: '6b0bf6c1082b7ce013138299', role: 'receptionist', branchIds: [branch._id.toString()] }, JWT_SECRET)
const H = t => ({ 'Content-Type': 'application/json', token: t })

const results = []
const check = (name, ok, extra) => { results.push({ name, ok, extra }); console.log(ok ? 'PASS' : 'FAIL', name, extra ?? '') }

// 1) old record: mongoose applies the schema default on read, so the API already returns EGP
let r = await fetch(BASE + '/api/admin/appointments', { headers: H(adminTok) })
let j = await r.json()
const oldAppt = (j.appointments || []).find(a => a.slotTime === '09:00')
check('old record listed', !!oldAppt)
check('old record reads back as EGP (schema default on read)', oldAppt && oldAppt.currency === 'EGP', JSON.stringify(oldAppt?.currency))

// 2) switch clinic currency to USD, book via direct booking -> stored USD
r = await fetch(BASE + '/api/settings', { method: 'PUT', headers: H(adminTok), body: JSON.stringify({ currency: 'USD' }) })
j = await r.json(); check('settings -> USD', j.success && j.settings.currency === 'USD')

r = await fetch(BASE + '/api/user/book-appointment', { method: 'POST', headers: H(patientTok), body: JSON.stringify({ docId: doctor._id.toString(), slotDate: '5_12_2025', slotTime: '10:00' }) })
j = await r.json(); check('direct booking succeeds', j.success === true, j.message)
let appt = await appointmentModel.findOne({ slotTime: '10:00' }).lean()
check('direct booking stored currency USD', appt && appt.currency === 'USD', JSON.stringify(appt?.currency))
check('direct booking amount', appt && appt.amount === 250)

// 3) switch clinic currency to a symbol "$", approve a request -> stored "$"
r = await fetch(BASE + '/api/settings', { method: 'PUT', headers: H(adminTok), body: JSON.stringify({ currency: '$' }) })
j = await r.json(); check('settings -> $', j.success && j.settings.currency === '$')

r = await fetch(BASE + '/api/appointment-request/create', { method: 'POST', headers: H(patientTok), body: JSON.stringify({ branchId: branch._id.toString(), doctorId: doctor._id.toString(), preferredDate: '2025-12-06', preferredTime: '11:00' }) })
j = await r.json(); check('request created', j.success === true, j.message)
const reqId = j.request && j.request._id

r = await fetch(BASE + `/api/appointment-request/${reqId}/review`, { method: 'PATCH', headers: H(recTok), body: JSON.stringify({ status: 'approved' }) })
j = await r.json(); check('request approved', j.success === true, j.message)
appt = await appointmentModel.findOne({ slotTime: '11:00' }).lean()
check('approved request stored currency $', appt && appt.currency === '$', JSON.stringify(appt?.currency))

// 4) free-text validation: any code works, empty rejected
r = await fetch(BASE + '/api/settings', { method: 'PUT', headers: H(adminTok), body: JSON.stringify({ currency: 'SAR' }) })
j = await r.json(); check('settings accepts SAR', j.success === true)
r = await fetch(BASE + '/api/settings', { method: 'PUT', headers: H(adminTok), body: JSON.stringify({ currency: '  ' }) })
j = await r.json(); check('settings rejects blank', j.success === false)

// 5) admin list now shows all three with their frozen currencies
r = await fetch(BASE + '/api/admin/appointments', { headers: H(adminTok) })
j = await r.json()
const summary = (j.appointments || []).map(a => ({ slotTime: a.slotTime, amount: a.amount, currency: a.currency ?? null }))
console.log('ADMIN LIST:', JSON.stringify(summary))

const failed = results.filter(x => !x.ok)
console.log(failed.length === 0 ? 'ALL PASS' : `${failed.length} FAILURES`)

await mongoose.disconnect()
server.kill()
await mongod.stop()
process.exit(failed.length === 0 ? 0 : 1)
