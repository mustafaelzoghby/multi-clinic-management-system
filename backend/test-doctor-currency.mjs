// Per-doctor currency: real server.js on in-memory Mongo.
import { spawn } from 'node:child_process'
import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
const JWT_SECRET = 'test-secret', PORT = 5793, BASE = `http://127.0.0.1:${PORT}`, DB = 'doccur'
const mongod = await MongoMemoryServer.create()
const mongoBase = mongod.getUri().replace(/\/$/, '')
const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, MONGODB_URI: mongoBase, DB_NAME: DB, JWT_SECRET, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'] })
server.stderr.on('data', d => process.stderr.write('[srv] ' + d))
for (let i = 0; i < 60; i++) { try { const r = await fetch(BASE + '/api/settings/public'); if (r.ok) break } catch {} await new Promise(r => setTimeout(r, 500)) }
await mongoose.connect(`${mongoBase}/${DB}`)
const { default: patientModel } = await import('./models/patientModel.js')
const { default: doctorModel } = await import('./models/doctorModel.js')
const { default: branchModel } = await import('./models/branchModel.js')
const { default: appointmentModel } = await import('./models/appointmentModel.js')
const patient = await patientModel.create({ patientId: 'P1', name: 'P', email: 'p@t.dev', password: 'x' })
const branch = await branchModel.create({ name: 'M', code: 'M', address: { line1: 'a' }, phone: '1', email: 'b@t.dev', workingDays: ['Monday'], day: 'Monday', open: '09:00', close: '17:00' })
const base = { password: 'x', speciality: 'C', degree: 'MD', experience: '5', about: 'a', address: { line1: 'a' }, date: Date.now() }
// OLD doctor: raw insert, no currency key
const oldId = (await doctorModel.collection.insertOne({ ...base, name: 'Old Doc', email: 'old@t.dev', fees: 100, available: true, slots_booked: {} })).insertedId.toString()
const adminTok = jwt.sign({ id: 'admin', role: 'admin' }, JWT_SECRET)
const patTok = jwt.sign({ id: patient._id.toString(), role: 'patient' }, JWT_SECRET)
const recTok = jwt.sign({ id: '6b0bf6c1082b7ce013138299', role: 'receptionist', branchIds: [branch._id.toString()] }, JWT_SECRET)
const H = t => ({ 'Content-Type': 'application/json', token: t })
let bad = 0
const check = (n, ok, x) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, x ?? '') }
const j = async r => r.json()

// clinic-wide default set to "$": must only be the default for NEW doctors
await fetch(BASE + '/api/settings', { method: 'PUT', headers: H(adminTok), body: JSON.stringify({ currency: '$' }) })

// 1) old doctor reads back EGP (not the clinic "$")
let list = await j(await fetch(BASE + '/api/user/../doctor/list'))
const old = (list.doctors || []).find(d => d.name === 'Old Doc')
check('old doctor reads EGP', old && old.currency === 'EGP', old?.currency)

// 2) add doctor with explicit USD, and one without currency (-> clinic default "$")
const add = async (name, email, cur) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ name, email, password: 'password123', speciality: 'C', degree: 'MD', experience: '5', about: 'a', fees: '250', address: JSON.stringify({ line1: 'a' }) })) f.append(k, v)
  if (cur !== undefined) f.append('currency', cur)
  return j(await fetch(BASE + '/api/admin/add-doctor', { method: 'POST', headers: { token: adminTok }, body: f }))
}
check('add doctor USD', (await add('Usd Doc', 'usd@t.dev', ' USD ')).success)
check('add doctor no currency', (await add('Def Doc', 'def@t.dev')).success)
check('add doctor blank currency rejected', (await add('Bad Doc', 'bad@t.dev', '  ')).success === false)
const usd = await doctorModel.findOne({ email: 'usd@t.dev' }).lean()
const def = await doctorModel.findOne({ email: 'def@t.dev' }).lean()
check('USD doctor stored trimmed USD', usd.currency === 'USD', usd.currency)
check('no-currency doctor gets clinic default $', def.currency === '$', def.currency)

// 3) doctor edits own currency to SAR
const docTok = jwt.sign({ id: usd._id.toString(), role: 'doctor' }, JWT_SECRET)
let r = await j(await fetch(BASE + '/api/doctor/update-profile', { method: 'POST', headers: H(docTok), body: JSON.stringify({ currency: 'SAR' }) }))
check('doctor edit currency SAR', r.success && r.profileData.currency === 'SAR', JSON.stringify(r.message))
await doctorModel.updateOne({ _id: usd._id }, { currency: 'USD' })

// 4) bookings snapshot the DOCTOR currency (clinic setting is "$")
const book = async (docId, t) => j(await fetch(BASE + '/api/user/book-appointment', { method: 'POST', headers: H(patTok), body: JSON.stringify({ docId, slotDate: '5_12_2025', slotTime: t }) }))
check('book old doctor', (await book(oldId, '09:00')).success)
check('book USD doctor', (await book(usd._id.toString(), '10:00')).success)
const a1 = await appointmentModel.findOne({ docId: oldId }).lean()
const a2 = await appointmentModel.findOne({ docId: usd._id.toString() }).lean()
check('old doctor booking stored EGP', a1.currency === 'EGP', a1.currency)
check('USD doctor booking stored USD', a2.currency === 'USD', a2.currency)

// 5) request approval path snapshots doctor currency
r = await j(await fetch(BASE + '/api/appointment-request/create', { method: 'POST', headers: H(patTok), body: JSON.stringify({ branchId: branch._id.toString(), doctorId: usd._id.toString(), preferredDate: '2025-12-06', preferredTime: '11:00' }) }))
r = await j(await fetch(BASE + `/api/appointment-request/${r.request._id}/review`, { method: 'PATCH', headers: H(recTok), body: JSON.stringify({ status: 'approved' }) }))
const a3 = await appointmentModel.findOne({ slotTime: '11:00' }).lean()
check('approved request stored USD', r.success && a3.currency === 'USD', a3?.currency)

// 6) later change of the doctor's currency does not touch old bookings
await doctorModel.updateOne({ _id: usd._id }, { currency: 'AED' })
const a2b = await appointmentModel.findById(a2._id).lean()
check('old booking keeps USD after doctor -> AED', a2b.currency === 'USD')

// 7) doctor dashboard carries the doctor currency
const dtok = jwt.sign({ id: usd._id.toString(), role: 'doctor' }, JWT_SECRET)
r = await j(await fetch(BASE + '/api/doctor/dashboard', { headers: H(dtok) }))
check('dashboard currency AED', r.dashData && r.dashData.currency === 'AED', r.dashData?.currency)

console.log(bad ? `${bad} FAILURES` : 'ALL PASS')
await mongoose.disconnect(); server.kill(); await mongod.stop(); process.exit(bad ? 1 : 0)
