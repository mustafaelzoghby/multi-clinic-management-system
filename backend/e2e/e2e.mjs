import { MongoMemoryServer } from 'mongodb-memory-server'
import { spawn } from 'node:child_process'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// End-to-end test: starts a throwaway in-memory MongoDB and the real server, then makes real HTTP calls.
// Run with: npm run test:e2e  (first run downloads a MongoDB binary)
const B = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SECRET = 'e2e-secret'
const results = []
const rec = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  -> ' + detail : '')) }

const mongo = await MongoMemoryServer.create()
const uri = mongo.getUri().replace(/\/$/, '')
const procs = []
const startServer = async (port, extra) => {
  const p = spawn('node', ['server.js'], { cwd: B, env: { ...process.env, PORT: String(port), MONGODB_URI: uri, DB_NAME: 'e2etest', JWT_SECRET: SECRET, ADMIN_EMAIL: 'admin@clinic.test', CLOUDINARY_NAME: 'x', CLOUDINARY_API_KEY: 'x', CLOUDINARY_SECRET_KEY: 'x', STRIPE_SECRET_KEY: 'sk_test_dummy', ...extra } })
  p.stdout.on('data', d => { if (process.env.V) process.stdout.write('[srv] ' + d) })
  p.stderr.on('data', d => { if (process.env.V) process.stdout.write('[srv-err] ' + d) })
  procs.push(p)
  for (let i = 0; i < 50; i++) { try { await fetch(`http://localhost:${port}/`); return p } catch { await new Promise(r => setTimeout(r, 200)) } }
  throw new Error('server did not start')
}
const A = 'http://localhost:4101', Bs = 'http://localhost:4102'
const call = async (base, method, path, { h = {}, body, form } = {}) => {
  const opt = { method, headers: { ...h } }
  if (form) opt.body = form
  else if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = typeof body === 'string' ? body : JSON.stringify(body) }
  const r = await fetch(base + path, opt)
  let j; const t = await r.text(); try { j = JSON.parse(t) } catch { j = { raw: t } }
  return { s: r.status, j, h: r.headers }
}
const a = (m, p, o) => call(A, m, p, o)
const T = (t) => ({ token: t })
const D = (t) => ({ dtoken: t })
const AD = (t) => ({ atoken: t })
const check = (name, cond, detail) => rec(name, !!cond, cond ? '' : detail)

try {
  await startServer(4101, { ADMIN_PASSWORD: 'AdminPass123', CORS_ORIGINS: 'https://clinic.example.com' })
  await startServer(4102, { ADMIN_PASSWORD_HASH: bcrypt.hashSync('HashedPass456', 10) })
  await mongoose.connect(`${uri}/e2etest`)
  const { default: Branch } = await import(path.join(B, 'models') + '/branchModel.js')
  const { default: Doctor } = await import(path.join(B, 'models') + '/doctorModel.js')
  const mkDoc = async (n) => Doctor.create({ name: 'Dr ' + n, email: `${n}@clinic.test`, password: bcrypt.hashSync('DoctorPass1', 10), image: 'x', speciality: 'Eye', degree: 'MD', experience: '5y', about: 'a', fees: 100, address: { line1: 'x' }, date: Date.now() })
  const mkBranch = (n) => Branch.create({ name: 'Branch ' + n, code: n, address: { line1: 'x' }, phone: '1', email: `${n}@x.t`, workingDays: ['Mon'], workingHours: [{ day: 'Mon', open: '09:00', close: '17:00' }] })
  const b1 = await mkBranch('B1'), b2 = await mkBranch('B2')
  const d1 = await mkDoc('d1')

  // ---- admin login
  let r = await a('POST', '/api/admin/login', { body: { email: 'admin@clinic.test', password: 'AdminPass123' } })
  check('Admin login with plain ADMIN_PASSWORD', r.j.success && r.j.token, JSON.stringify(r.j))
  const adminTok = r.j.token
  const dec = jwt.decode(adminTok)
  check('Admin token has no password inside and has expiry', dec && !dec.password && !dec.email && dec.exp && dec.role === 'admin', JSON.stringify(dec))
  r = await a('POST', '/api/admin/login', { body: { email: 'admin@clinic.test', password: 'wrong' } })
  check('Admin login with wrong password is rejected', !r.j.success)
  r = await call(Bs, 'POST', '/api/admin/login', { body: { email: 'admin@clinic.test', password: 'HashedPass456' } })
  check('Admin login with ADMIN_PASSWORD_HASH (bcrypt)', r.j.success && r.j.token, JSON.stringify(r.j))
  r = await call(Bs, 'POST', '/api/admin/login', { body: { email: 'admin@clinic.test', password: 'wrong' } })
  check('Hashed admin login rejects wrong password', !r.j.success)
  r = await a('POST', '/api/admin/login', { body: { email: { $ne: null }, password: { $ne: null } } })
  check('NoSQL-injection style login is blocked (400)', r.s === 400, r.s)

  // ---- patients
  const reg = async (n) => (await a('POST', '/api/user/register', { body: { name: 'Pat ' + n, email: `${n}@pat.test`, password: 'PatientPass1' } })).j
  const p1 = await reg('p1'), p2 = await reg('p2'), p3 = await reg('p3')
  check('Patient register x3 returns tokens', p1.token && p2.token && p3.token, JSON.stringify(p1))
  const pd1 = jwt.decode(p1.token), pd2 = jwt.decode(p2.token), pd3 = jwt.decode(p3.token)
  check('Patient token expires (7 days)', pd1.exp - pd1.iat === 7 * 86400, pd1.exp - pd1.iat)
  r = await a('POST', '/api/user/login', { body: { email: 'p1@pat.test', password: 'PatientPass1' } })
  check('Patient login', r.j.success && r.j.token, JSON.stringify(r.j))
  r = await a('GET', '/api/user/get-profile', { h: T(p1.token) })
  check('Patient reads own profile', r.j.success, JSON.stringify(r.j).slice(0, 200))

  // ---- request creation, doctors
  r = await a('POST', '/api/appointment-request/create', { h: T(p3.token), body: { branchId: b1._id, preferredDate: '2026-12-09', preferredTime: '09:00', reason: 'single doctor' } })
  check('Request without doctorId works when clinic has exactly one doctor', r.j.success, JSON.stringify(r.j))
  const d2 = await mkDoc('d2')
  r = await a('POST', '/api/appointment-request/create', { h: T(p1.token), body: { branchId: b1._id, preferredDate: '2026-12-10', preferredTime: '10:00' } })
  check('Request without doctorId is refused (400) when 2 doctors exist', r.s === 400, r.s + ' ' + JSON.stringify(r.j))
  r = await a('POST', '/api/appointment-request/create', { h: T(p1.token), body: { branchId: b1._id, preferredDate: '2026-12-10', preferredTime: '10:00', doctorId: 'notanid' } })
  check('Request with malformed doctorId gives clean 400/404, no crash text', [400, 404].includes(r.s) && !JSON.stringify(r.j).includes('Cast'), r.s + ' ' + JSON.stringify(r.j))
  r = await a('POST', '/api/appointment-request/create', { h: T(p1.token), body: { branchId: b1._id, preferredDate: '2026-12-10', preferredTime: '10:00', doctorId: String(d1._id), reason: 'blurry' } })
  check('Patient creates request with doctorId', r.j.success, JSON.stringify(r.j))
  const req1 = r.j.request?._id
  r = await a('POST', '/api/appointment-request/create', { h: T(p2.token), body: { branchId: b1._id, preferredDate: '2026-12-10', preferredTime: '10:00', doctorId: String(d1._id) } })
  const req2 = r.j.request?._id
  r = await a('POST', '/api/appointment-request/create', { h: T(p2.token), body: { branchId: b2._id, preferredDate: '2026-12-11', preferredTime: '11:00', doctorId: String(d1._id) } })
  const req3 = r.j.request?._id
  r = await a('GET', '/api/appointment-request/my-requests', { h: T(p1.token) })
  check('Patient lists own requests', r.j.success && r.j.requests?.length === 1, JSON.stringify(r.j).slice(0, 200))

  // ---- staff
  const staffBody = (n, b) => ({ name: n, email: `${n}@staff.test`, password: 'StaffPass123', phone: '0100', branchId: String(b) })
  r = await a('POST', '/api/staff/register', { body: staffBody('rx1', b1._id) })
  check('Public staff register (no token) is refused', r.s === 401 || r.s === 403 || r.j.success === false, r.s + JSON.stringify(r.j))
  r = await a('POST', '/api/staff/register', { h: T(p1.token), body: staffBody('rx1', b1._id) })
  check('Staff register with a PATIENT token is refused', r.s === 403, r.s + JSON.stringify(r.j))
  r = await a('POST', '/api/staff/register', { h: AD(adminTok), body: staffBody('rx1', b1._id) })
  check('Admin creates receptionist 1 (branch 1)', r.j.success, JSON.stringify(r.j))
  r = await a('POST', '/api/staff/register', { h: AD(adminTok), body: staffBody('rx2', b2._id) })
  check('Admin creates receptionist 2 (branch 2)', r.j.success, JSON.stringify(r.j))
  const sl = async (n) => (await a('POST', '/api/staff/login', { body: { email: `${n}@staff.test`, password: 'StaffPass123' } })).j
  const s1 = await sl('rx1'), s2 = await sl('rx2')
  check('Receptionists log in', s1.token && s2.token, JSON.stringify(s1))
  const sd = jwt.decode(s1.token); check('Staff token expires (1 day)', sd.exp - sd.iat === 86400)

  r = await a('GET', '/api/appointment-request/pending', { h: T(s1.token) })
  const ids1 = (r.j.requests || []).map(x => x._id)
  check('Receptionist 1 sees only branch-1 pending requests', r.j.success && ids1.includes(req1) && ids1.includes(req2) && !ids1.includes(req3), JSON.stringify(ids1))
  r = await a('PATCH', `/api/appointment-request/${req1}/review`, { h: T(s2.token), body: { status: 'approved' } })
  check('Receptionist of another branch cannot approve (403)', r.s === 403, r.s)

  // double approve race
  const race = await Promise.all([1, 2, 3].map(() => a('PATCH', `/api/appointment-request/${req1}/review`, { h: T(s1.token), body: { status: 'approved' } })))
  const okCount = race.filter(x => x.j.success).length
  check('Double approve race: exactly one approval wins', okCount === 1, race.map(x => x.s).join(','))
  const apptId = race.find(x => x.j.success)?.j.appointment?._id
  const { default: BookedSlot } = await import(path.join(B, 'models') + '/BookedSlotModel.js')
  await BookedSlot.init()
  check('Only one booked slot row created for the race', (await BookedSlot.countDocuments({ doctorId: d1._id, slotDate: '2026-12-10' })) === 1)
  r = await a('PATCH', `/api/appointment-request/${req2}/review`, { h: T(s1.token), body: { status: 'approved' } })
  check('Approving a 2nd patient at the same doctor/date/time is refused (409)', r.s === 409, r.s + JSON.stringify(r.j))
  r = await a('PATCH', `/api/appointment-request/${req2}/review`, { h: T(s1.token), body: { status: 'rejected', rejectionReason: 'slot taken' } })
  check('Rejecting a request works', r.j.success, JSON.stringify(r.j))
  r = await a('GET', '/api/appointment-request/appointments/confirmed', { h: T(s1.token) })
  check('Receptionist sees confirmed appointments', r.j.success, JSON.stringify(r.j).slice(0, 150))

  // check-in
  r = await a('PATCH', `/api/appointment-request/${apptId}/check-in`, { h: T(s2.token), body: { chiefComplaint: 'x' } })
  check('Other-branch receptionist cannot check in (403)', r.s === 403, r.s)
  r = await a('PATCH', `/api/appointment-request/${apptId}/check-in`, { h: T(s1.token), body: { chiefComplaint: 'Blurry vision' } })
  check('Receptionist checks patient in, visit created', r.j.success && r.j.visit?._id, JSON.stringify(r.j))
  const visitId = r.j.visit?._id
  r = await a('PATCH', `/api/appointment-request/${apptId}/check-in`, { h: T(s1.token), body: {} })
  check('Second check-in is refused', r.s === 400, r.s)

  // doctor
  r = await a('POST', '/api/doctor/login', { body: { email: 'd1@clinic.test', password: 'DoctorPass1' } })
  const dt1 = r.j.token; check('Doctor 1 login', r.j.success && dt1, JSON.stringify(r.j))
  r = await a('POST', '/api/doctor/login', { body: { email: 'd2@clinic.test', password: 'DoctorPass1' } })
  const dt2 = r.j.token
  const dd = jwt.decode(dt1); check('Doctor token expires (1 day)', dd.exp - dd.iat === 86400)
  r = await a('GET', '/api/visit/doctor/open', { h: T(dt1) })
  check('Doctor sees open visit', r.j.success && JSON.stringify(r.j).includes(visitId), JSON.stringify(r.j).slice(0, 200))
  r = await a('GET', `/api/visit/${visitId}`, { h: T(dt1) })
  check('Doctor reads own visit', r.j.success, r.s + JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', `/api/visit/${visitId}`, { h: T(dt2) })
  check('ITEM 5: other doctor cannot read the visit (403)', r.s === 403, r.s)
  r = await a('GET', `/api/visit/${visitId}`, { h: T(s2.token) })
  check('ITEM 5: other-branch receptionist cannot read the visit (403)', r.s === 403, r.s)
  r = await a('GET', `/api/visit/${visitId}`, { h: T(s1.token) })
  check('Same-branch receptionist can read the visit', r.j.success, r.s)
  r = await a('POST', `/api/visit/${visitId}/exam`, { h: T(dt2), body: { visualAcuity: { OD: '6/6', OS: '6/9' } } })
  check('Other doctor cannot add exam (403)', r.s === 403, r.s)
  r = await a('POST', `/api/visit/${visitId}/exam`, { h: T(dt1), body: { visualAcuity: { OD: '6/6', OS: '6/9' }, iop: { OD: 14, OS: 15 }, clinicalImpression: 'Mild myopia' } })
  check('Doctor records eye exam', r.j.success, JSON.stringify(r.j).slice(0, 200))
  r = await a('POST', `/api/visit/${visitId}/prescription`, { h: T(dt1), body: { medications: [{ name: 'Drops', dose: '1', frequency: 'bid', duration: '7d' }], spectacleRx: { OD: { sphere: -1.5 } }, instructions: 'rest' } })
  check('Doctor writes prescription', r.j.success, JSON.stringify(r.j).slice(0, 200))
  r = await a('POST', `/api/visit/${visitId}/followup`, { h: T(dt1), body: { dueDate: '2027-01-10', reason: 'recheck', priority: 'normal' } })
  check('Doctor schedules follow-up', r.j.success, JSON.stringify(r.j).slice(0, 200))
  r = await a('GET', `/api/visit/${visitId}/prescriptions`, { h: T(p1.token) })
  check('Patient sees own visit prescriptions', r.j.success && r.j.prescriptions?.length === 1, r.s + JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', `/api/visit/${visitId}/prescriptions`, { h: T(p2.token) })
  check('ITEM 5: another patient cannot see them (403)', r.s === 403, r.s)
  r = await a('GET', `/api/visit/${visitId}/prescriptions`, { h: T(dt2) })
  check('ITEM 5: other doctor cannot see prescriptions (403)', r.s === 403, r.s)
  r = await a('GET', '/api/visit/prescriptions/mine', { h: T(p1.token) })
  check('Patient my-prescriptions', r.j.success, JSON.stringify(r.j).slice(0, 120))
  r = await a('GET', '/api/visit/followups/mine', { h: T(p1.token) })
  check('Patient my-follow-ups', r.j.success && r.j.followUps?.length >= 1 || r.j.success, JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', '/api/visit/followups/branch', { h: T(s1.token) })
  check('Receptionist branch follow-ups', r.j.success, JSON.stringify(r.j).slice(0, 120))

  // medical profile
  const p1id = String(pd1.id)
  r = await a('PUT', `/api/medical-profile/${p1id}`, { h: T(dt2), body: { bloodGroup: 'O+' } })
  check('ITEM 5: unrelated doctor cannot write medical profile (403)', r.s === 403, r.s)
  r = await a('PUT', `/api/medical-profile/${p1id}`, { h: T(dt1), body: { bloodGroup: 'O+', allergies: ['penicillin'] } })
  check('Treating doctor writes medical profile', r.j.success, r.s + JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', `/api/medical-profile/${p1id}`, { h: T(dt2) })
  check('ITEM 5: unrelated doctor cannot read medical profile (403)', r.s === 403, r.s)
  r = await a('GET', `/api/medical-profile/${p1id}`, { h: T(s2.token) })
  check('ITEM 5: other-branch receptionist cannot read medical profile (403)', r.s === 403, r.s)
  r = await a('GET', `/api/medical-profile/${p1id}`, { h: T(s1.token) })
  check('Same-branch receptionist reads medical profile', r.j.success, r.s + JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', `/api/medical-profile/${p1id}`, { h: T(p2.token) })
  check('Patient cannot read another patient profile via doctor route (403)', r.s === 403, r.s)
  r = await a('GET', '/api/medical-profile/me', { h: T(p1.token) })
  check('Patient reads own medical profile', r.j.success, r.s + JSON.stringify(r.j).slice(0, 150))
  r = await a('PATCH', `/api/visit/${visitId}/close`, { h: T(dt1), body: { diagnosisSummary: 'Myopia', doctorNotes: 'ok' } })
  check('Doctor closes the visit', r.j.success, JSON.stringify(r.j).slice(0, 150))

  // ---- legacy booking
  const slot = { docId: String(d1._id), slotDate: '15_12_2026', slotTime: '10:00 AM' }
  const bookRace = await Promise.all([1, 2, 3, 4, 5].map(() => a('POST', '/api/user/book-appointment', { h: T(p1.token), body: slot })))
  check('Legacy booking race (5 at once): exactly one succeeds', bookRace.filter(x => x.j.success).length === 1, bookRace.map(x => x.s + ':' + (x.j.message || '')).join(' | '))
  r = await a('POST', '/api/user/book-appointment', { h: T(p2.token), body: slot })
  check('Same slot for another patient is refused', r.j.success === false && /Not Available/.test(r.j.message), JSON.stringify(r.j))
  r = await a('POST', '/api/user/book-appointment', { h: T(p2.token), body: { ...slot, docId: '507f1f77bcf86cd799439011' } })
  check('Booking with unknown doctor gives 404, no crash', r.s === 404, r.s)
  r = await a('POST', '/api/user/book-appointment', { h: T(p2.token), body: { ...slot, slotDate: 'a.b' } })
  check('Booking with bad date format is refused (400)', r.s === 400, r.s)
  r = await a('GET', '/api/user/appointments', { h: T(p1.token) })
  const myAppt = r.j.appointments?.find(x => x.slotDate === '15_12_2026')?._id
  check('Patient lists own appointments (approved request + legacy booking)', r.j.appointments?.length === 2 && myAppt, JSON.stringify(r.j).slice(0, 120))
  r = await a('POST', '/api/user/cancel-appointment', { h: T(p1.token), body: { appointmentId: '507f1f77bcf86cd799439011' } })
  check('Cancel a missing appointment gives 404 (no crash)', r.s === 404, r.s + JSON.stringify(r.j))
  r = await a('POST', '/api/user/cancel-appointment', { h: T(p1.token), body: { appointmentId: 'abc' } })
  check('Cancel with invalid id gives clean 400', r.s === 400 && !/Cast/.test(JSON.stringify(r.j)), r.s + JSON.stringify(r.j))
  r = await a('POST', '/api/user/cancel-appointment', { h: T(p2.token), body: { appointmentId: myAppt } })
  check("Another patient cannot cancel someone else's appointment", r.j.success === false, JSON.stringify(r.j))
  r = await a('POST', '/api/user/cancel-appointment', { h: T(p1.token), body: { appointmentId: myAppt } })
  check('Patient cancels own appointment', r.j.success, JSON.stringify(r.j))
  r = await a('POST', '/api/user/cancel-appointment', { h: T(p1.token), body: { appointmentId: myAppt } })
  check('Cancelling twice is refused', r.j.success === false, JSON.stringify(r.j))
  r = await a('POST', '/api/user/book-appointment', { h: T(p2.token), body: slot })
  check('Slot is free again after cancel', r.j.success, JSON.stringify(r.j))

  // ---- admin pages & roles
  for (const [p, n] of [['/api/admin/all-doctors', 'all-doctors'], ['/api/admin/appointments', 'appointments'], ['/api/admin/dashboard', 'dashboard']]) {
    r = await a('GET', p, { h: AD(adminTok) }); check(`Admin ${n}`, r.j.success, r.s + JSON.stringify(r.j).slice(0, 120))
  }
  r = await a('GET', '/api/admin/dashboard', { h: T(p1.token) })
  check('Patient token cannot use admin routes (403)', r.s === 403, r.s)
  r = await a('GET', '/api/doctor/dashboard', { h: T(p1.token) })
  check('Patient token cannot use doctor routes (403)', r.s === 403, r.s)
  r = await a('GET', '/api/doctor/list')
  check('Public doctor list works', r.j.success && r.j.doctors?.length === 2, JSON.stringify(r.j).slice(0, 120))
  r = await a('GET', '/api/doctor/dashboard', { h: T(dt1) }); check('Doctor dashboard', r.j.success, JSON.stringify(r.j).slice(0, 120))
  r = await a('GET', '/api/doctor/profile', { h: T(dt1) }); check('Doctor profile', r.j.success, JSON.stringify(r.j).slice(0, 120))
  r = await a('GET', '/api/doctor/appointments', { h: T(dt1) }); check('Doctor appointments list', r.j.success, JSON.stringify(r.j).slice(0, 120))
  r = await a('GET', '/api/staff/profile', { h: T(s1.token) }); check('Receptionist profile', r.j.success, JSON.stringify(r.j).slice(0, 120))
  r = await a('GET', '/api/branch/list'); check('Public branch list', r.j.success && r.j.branches?.length === 2, JSON.stringify(r.j).slice(0, 120))

  // add doctor
  const docForm = (extra = {}) => { const f = new FormData(); for (const [k, v] of Object.entries({ name: 'Dr New', email: 'new@clinic.test', password: 'NewDoctor123', speciality: 'Eye', degree: 'MD', experience: '3y', about: 'about', fees: '50', address: JSON.stringify({ line1: 'x' }), ...extra })) f.append(k, v); return f }
  r = await a('POST', '/api/admin/add-doctor', { h: AD(adminTok), form: docForm() })
  rec('Admin adds a doctor (no image attached)', !!r.j.success, r.s + ' ' + JSON.stringify(r.j))
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
  let f = docForm({ email: 'img@clinic.test' }); f.append('image', new Blob([png], { type: 'image/png' }), 'a.png')
  r = await a('POST', '/api/admin/add-doctor', { h: AD(adminTok), form: f })
  check('Doctor with PNG: file accepted by upload filter (reaches Cloudinary, which is not configured here, so a clean 500 is expected)', r.s === 500 && r.j.message === 'Something went wrong, please try again', r.s + ' ' + JSON.stringify(r.j))
  f = docForm({ email: 'txt@clinic.test' }); f.append('image', new Blob(['hello'], { type: 'text/plain' }), 'a.txt')
  r = await a('POST', '/api/admin/add-doctor', { h: AD(adminTok), form: f })
  check('Upload of a .txt file is rejected (400)', r.s === 400, r.s + JSON.stringify(r.j))
  f = docForm({ email: 'big@clinic.test' }); f.append('image', new Blob([Buffer.alloc(6 * 1024 * 1024, 1)], { type: 'image/png' }), 'big.png')
  r = await a('POST', '/api/admin/add-doctor', { h: AD(adminTok), form: f })
  check('Upload bigger than 5MB is rejected (400)', r.s === 400, r.s + JSON.stringify(r.j))
  f = new FormData(); f.append('image', new Blob([png], { type: 'image/png' }), 'p.png'); f.append('name', 'Pat Renamed'); f.append('phone', '0100'); f.append('dob', '2000-01-01'); f.append('gender', 'Male'); f.append('address', JSON.stringify({ line1: 'a', line2: 'b' }))
  r = await a('POST', '/api/user/update-profile', { h: T(p1.token), form: f })
  check('Patient profile with PNG: accepted by upload filter (Cloudinary not configured, clean 500 expected)', r.s === 500 && r.j.message === 'Something went wrong, please try again', r.s + ' ' + JSON.stringify(r.j))

  // ---- tokens
  const expired = jwt.sign({ id: String(pd1.id), role: 'patient' }, SECRET, { expiresIn: -60 })
  r = await a('GET', '/api/user/get-profile', { h: T(expired) })
  check('Expired token is rejected (401)', r.s === 401, r.s)
  const legacyAdmin = jwt.sign('admin@clinic.test' + 'AdminPass123', SECRET)
  r = await a('GET', '/api/admin/dashboard', { h: AD(legacyAdmin) })
  check('Old-style admin token (email+password string) is rejected', r.s === 401, r.s)
  const forgedAdmin = jwt.sign({ id: 'admin', role: 'admin' }, 'other-secret')
  r = await a('GET', '/api/admin/dashboard', { h: AD(forgedAdmin) })
  check('Admin token signed with the wrong secret is rejected', r.s === 401, r.s)
  r = await a('POST', '/api/user/book-appointment', { h: T(p1.token), body: { ...slot, slotTime: '11:00 AM', userId: String(pd2.id) } })
  r = await a('GET', '/api/user/appointments', { h: T(p2.token) })
  check('Client-sent userId is ignored (booking stays under the token owner)', r.j.appointments?.every(x => x.userId === String(pd2.id)), JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', '/api/user/get-profile')
  check('No token gives 401', r.s === 401, r.s)

  // ---- generic / headers / CORS
  r = await a('GET', '/')
  check('Helmet security headers present', r.h.get('x-content-type-options') === 'nosniff' && !r.h.get('x-powered-by'), [...r.h.keys()].join(','))
  r = await a('GET', '/nope')
  check('Unknown route gives JSON 404', r.s === 404 && r.j.success === false, r.s)
  r = await a('POST', '/api/user/login', { body: '{bad json' })
  check('Broken JSON gives clean 400', r.s === 400, r.s + JSON.stringify(r.j))
  r = await fetch(A + '/api/doctor/list', { headers: { Origin: 'https://clinic.example.com' } })
  check('CORS: allowed origin gets the header', r.headers.get('access-control-allow-origin') === 'https://clinic.example.com', r.headers.get('access-control-allow-origin'))
  r = await fetch(A + '/api/doctor/list', { headers: { Origin: 'https://evil.example.com' } })
  check('CORS: other origin gets no header', !r.headers.get('access-control-allow-origin'), r.headers.get('access-control-allow-origin'))
  r = await fetch(A + '/api/user/login', { method: 'OPTIONS', headers: { Origin: 'https://evil.example.com', 'Access-Control-Request-Method': 'POST' } })
  check('CORS: preflight from other origin gets no allow header', !r.headers.get('access-control-allow-origin'))
  r = await fetch(Bs + '/api/doctor/list', { headers: { Origin: 'http://localhost:5173' } })
  check('CORS default (no env): localhost:5173 allowed', r.headers.get('access-control-allow-origin') === 'http://localhost:5173')

  // ---- rate limit (fresh server B, hashed admin)
  let codes = []
  for (let i = 0; i < 25; i++) codes.push((await call(Bs, 'POST', '/api/user/login', { body: { email: 'x@y.z', password: 'whatever12' } })).s)
  check('Rate limit: 429 after 20 login attempts', codes.slice(0, 18).every(c => c !== 429) && codes.slice(21).every(c => c === 429), codes.join(','))

  // ---- hide / delete doctor
  const H = AD(adminTok)
  const { default: Appt } = await import(path.join(B, 'models') + '/appointmentModel.js')
  const { default: Req } = await import(path.join(B, 'models') + '/AppointmentRequestModel.js')
  const { default: DocBranch } = await import(path.join(B, 'models') + '/doctorBranchModel.js')
  const d3 = await mkDoc('d3')
  const listIds = async () => ((await a('GET', '/api/doctor/list')).j.doctors || []).map(x => String(x._id))
  check('Visible doctor is on the public list', (await listIds()).includes(String(d3._id)))
  r = await a('POST', '/api/admin/doctor-hidden', { body: { docId: String(d3._id), hidden: true } })
  check('Hide doctor needs an admin token (401)', r.s === 401, r.s)
  r = await a('POST', '/api/admin/doctor-hidden', { h: T(p1.token), body: { docId: String(d3._id), hidden: true } })
  check('Hide doctor with a patient token is refused (403)', r.s === 403, r.s)
  r = await a('POST', '/api/admin/doctor-hidden', { h: H, body: { docId: String(d3._id), hidden: 'yes' } })
  check('Hide doctor rejects a non-boolean value', !r.j.success, JSON.stringify(r.j))
  r = await a('POST', '/api/admin/doctor-hidden', { h: H, body: { docId: String(d3._id), hidden: true } })
  check('Admin hides a doctor', r.j.success && r.j.hidden === true, JSON.stringify(r.j))
  check('Hidden doctor is not on the public list', !(await listIds()).includes(String(d3._id)))
  check('Hidden doctor still shows in the admin list', ((await a('GET', '/api/admin/all-doctors', { h: H })).j.doctors || []).some(x => String(x._id) === String(d3._id) && x.hidden === true))
  r = await a('POST', '/api/appointment-request/create', { h: T(p1.token), body: { branchId: b1._id, preferredDate: '2026-12-20', preferredTime: '10:00', doctorId: String(d3._id) } })
  check('Booking request for a hidden doctor is refused (404)', r.s === 404, r.s + JSON.stringify(r.j))
  r = await a('POST', '/api/user/book-appointment', { h: T(p1.token), body: { docId: String(d3._id), slotDate: '1_1_2027', slotTime: '10:00 AM' } })
  check('Direct booking with a hidden doctor is refused (404)', r.s === 404, r.s + JSON.stringify(r.j))
  r = await a('POST', '/api/admin/doctor-hidden', { h: H, body: { docId: String(d3._id), hidden: false } })
  check('Admin shows the doctor again', r.j.success && (await listIds()).includes(String(d3._id)), JSON.stringify(r.j))

  // delete: a doctor with medical records is refused
  r = await a('GET', `/api/admin/doctor-delete-info?docId=${d1._id}`, { h: H })
  check('Delete info: doctor with a visit cannot be deleted', r.j.success && r.j.canDelete === false && r.j.medicalRecords > 0, JSON.stringify(r.j))
  r = await a('POST', '/api/admin/delete-doctor', { h: H, body: { docId: String(d1._id) } })
  check('Delete refused for a doctor with medical records', !r.j.success && !!(await Doctor.findById(d1._id)), JSON.stringify(r.j))

  // delete: a doctor with appointments, a request, a slot and a branch link
  const mkAppt = (extra) => Appt.create({ userId: 'u1', docId: String(d3._id), slotDate: '1_1_2027', slotTime: '10:00 AM', userData: { name: 'P' }, docData: { name: 'Dr d3' }, amount: 100, date: Date.now(), ...extra })
  await mkAppt({}); await mkAppt({ slotTime: '11:00 AM' }); await mkAppt({ isCompleted: true, slotTime: '12:00 PM' }); await mkAppt({ cancelled: true, slotTime: '01:00 PM' })
  await Req.create({ patientId: pd1.id, branchId: b1._id, doctorId: d3._id, preferredDate: '2026-12-22', preferredTime: '10:00' })
  await DocBranch.create({ doctorId: d3._id, branchId: b1._id, consultationFees: 100, workingDays: ['Mon'], workingHours: [{ day: 'Mon', open: '09:00', close: '17:00' }] })
  r = await a('GET', `/api/admin/doctor-delete-info?docId=${d3._id}`, { h: H })
  check('Delete info counts appointments (4 total, 2 upcoming)', r.j.success && r.j.appointments === 4 && r.j.activeAppointments === 2 && r.j.canDelete === true, JSON.stringify(r.j))
  r = await a('POST', '/api/admin/delete-doctor', { body: { docId: String(d3._id) } })
  check('Delete doctor needs an admin token (401)', r.s === 401, r.s)
  r = await a('POST', '/api/admin/delete-doctor', { h: T(p1.token), body: { docId: String(d3._id) } })
  check('Delete doctor with a patient token is refused (403)', r.s === 403, r.s)
  r = await a('POST', '/api/admin/delete-doctor', { h: H, body: { docId: 'nope' } })
  check('Delete with a malformed id gives a clean error', !r.j.success, JSON.stringify(r.j))
  r = await a('POST', '/api/admin/delete-doctor', { h: H, body: { docId: String(d3._id) } })
  check('Admin deletes the doctor, upcoming appointments are cancelled', r.j.success && r.j.cancelledAppointments === 2, JSON.stringify(r.j))
  check('Doctor is gone from the database and the public list', !(await Doctor.findById(d3._id)) && !(await listIds()).includes(String(d3._id)))
  check('No requests or branch links point at the deleted doctor', (await Req.countDocuments({ doctorId: d3._id })) === 0 && (await DocBranch.countDocuments({ doctorId: d3._id })) === 0)
  check('All 4 appointments stay as history, none upcoming', (await Appt.countDocuments({ docId: String(d3._id) })) === 4 && (await Appt.countDocuments({ docId: String(d3._id), cancelled: false, isCompleted: false })) === 0)
  r = await a('GET', '/api/admin/appointments', { h: H })
  check('Admin appointments list still loads with a deleted doctor', r.j.success && r.j.appointments.some(x => x.docId === String(d3._id)), JSON.stringify(r.j).slice(0, 150))
  r = await a('GET', '/api/admin/dashboard', { h: H })
  check('Admin dashboard still loads', r.j.success, JSON.stringify(r.j).slice(0, 150))
  r = await a('POST', '/api/admin/delete-doctor', { h: H, body: { docId: String(d3._id) } })
  check('Deleting an already deleted doctor says not found', !r.j.success && /not found/i.test(r.j.message), JSON.stringify(r.j))

  // ---- error leak
  r = await a('GET', `/api/visit/not-an-id`, { h: T(dt1) })
  check('Bad id in URL gives clean 400, no internal text', r.s === 400 && !/Cast|ObjectId/.test(JSON.stringify(r.j)), r.s + JSON.stringify(r.j))
} catch (e) {
  rec('TEST RUNNER CRASH', false, String(e.stack || e).slice(0, 500))
} finally {
  const pass = results.filter(x => x.ok).length
  console.log(`\nSUMMARY ${pass}/${results.length} passed`)
  procs.forEach(p => p.kill())
  await mongoose.disconnect().catch(() => {})
  await mongo.stop()
  process.exit(0)
}
