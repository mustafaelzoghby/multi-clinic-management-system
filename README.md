# Clinova: Multi-Branch Clinic Management System

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

A full-stack web app for clinics with several branches and several specialties. A patient requests an appointment at a branch, the receptionist approves it, the doctor runs the visit and writes a prescription, and the patient gets it as a PDF. The admin manages doctors, branches and settings.

**Live demo:** https://clinova-clinic-one.vercel.app
The API runs on a free Render plan, so the first request after a quiet period can take up to a minute.

<!-- Demo video: add the link here once it is uploaded -->

![Home page](docs/screenshots/01-home.jpg)

## Features

- **Appointments per branch.** Patients pick a branch, a doctor and a time. Receptionists approve or reject requests for their own branch only. Slots are reserved atomically, so a doctor cannot be double booked.
- **Visits and prescriptions per specialty.** Six prescription layouts (ophthalmology, dental, pediatrics, dermatology, cardiology, gynecology). Doctors and patients can download a prescription as a PDF.
- **Doctor profiles with photos.** Photo upload with a crop and zoom tool, so every face fits the doctor card.
- **Dark mode.** A sun/moon button in every top bar switches between light and dark. The choice is saved in the browser, and with no saved choice the app follows the device setting.
- **Six languages with RTL.** English, Arabic (right to left), French, German, Italian and Spanish.
- **Patient area.** Requests, appointments, prescriptions, follow-ups and a medical profile.
- **Manual payments.** The patient opens the clinic's payment app (InstaPay, Vodafone Cash and similar), pays outside the site and sends a payment claim. The receptionist confirms or rejects it. No card data touches the app.
- **Roles and privacy.** Patient, receptionist, doctor and admin. Medical records are checked per patient and per branch.

| Doctors | Request an appointment |
| --- | --- |
| ![Doctors](docs/screenshots/02-doctors.jpg) | ![Request an appointment](docs/screenshots/03-request-appointment.jpg) |
| **Admin: doctors and photo crop** | **Prescription PDF** |
| ![Admin doctors](docs/screenshots/04-admin-doctors.jpg) | ![Prescription](docs/screenshots/06-prescription-pdf.jpg) |
| **Crop and zoom tool** | **Arabic, right to left** |
| ![Photo crop](docs/screenshots/05-photo-crop.jpg) | ![Arabic prescriptions](docs/screenshots/07-arabic-rtl-prescriptions.jpg) |

| Light | Dark |
| --- | --- |
| ![Home, light mode](docs/screenshots/08-home-light.jpg) | ![Home, dark mode](docs/screenshots/08-home-dark.jpg) |

All data in the screenshots is test data.

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, react-i18next
- **Backend:** Node.js, Express, MongoDB with Mongoose, JWT auth, bcrypt, Helmet, rate limiting
- **Images:** Cloudinary
- **Quality:** Node test runner, an end-to-end suite on an in-memory MongoDB, GitHub Actions CI
- **Delivery:** Docker and Docker Compose, images on GitHub Container Registry, Vercel (frontend), Render (API)

## Roles

| Role | What they can do |
| --- | --- |
| Patient | Register and log in, request an appointment at a branch, see requests, appointments, prescriptions and follow-ups, keep a medical profile, pay through the clinic's payment app and send a payment claim |
| Receptionist | Log in to the receptionist portal, see and approve or reject appointment requests for their own branch(es), confirm payments, check patients in (opens a visit) |
| Doctor | Log in, see appointments and open visits, record the exam, write prescriptions, schedule follow-ups, close the visit |
| Admin | Log in, add doctors and change their photos, see all appointments and the dashboard, create receptionist accounts, set the clinic currency and payment apps |

Receptionists and doctors only see patients they have a visit or request with (receptionists: only in their own branches).

## Project structure

```
backend/    Express API (controllers, routes, models, middleware, tests)
frontend/   React app (patient site, receptionist portal, doctor and admin portal)
.github/    CI workflow (backend tests, frontend build, Docker smoke test, image publish)
```

Main URLs in the frontend: `/` (patients), `/staff/login` (receptionist), `/admin/login` (admin and doctor).

## Run it locally

You need Node.js 18 or newer and a MongoDB database (local or Atlas).

1. Backend

   ```bash
   cd backend
   npm install
   cp .env.example .env     # then fill in the values
   npm run server           # API on http://localhost:4000
   ```

2. Frontend

   ```bash
   cd frontend
   npm install
   cp .env.example .env     # set VITE_BACKEND_URL to the backend URL
   npm run dev
   ```

## Run it with Docker

One command starts MongoDB, the API and the web app. You need Docker with Compose.

```bash
cp .env.docker.example .env     # fill in JWT_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD_HASH
docker compose up --build
```

- Web app: http://localhost:8080
- API: http://localhost:4000
- Data is kept in the `mongo-data` volume. `docker compose down -v` removes it.
- All secrets come from `.env` (ignored by git). Nothing secret is in the images or the repo.
- `VITE_BACKEND_URL` is baked into the web app at build time. Change it in `.env` and rebuild if the API is not on localhost:4000.

CI (`.github/workflows/ci.yml`) runs the backend tests, the frontend build, and a Docker job that builds both images, starts the stack with compose and smoke-tests it. On a push to `main` it also publishes the images to GitHub Container Registry (`clinova-backend`, `clinova-frontend`). Production on Render and Vercel is unchanged.

### Environment variables (backend)

See `backend/.env.example` for the full list. The important ones:

- `MONGODB_URI`, `JWT_SECRET`: required.
- `DB_NAME`: database name (default `prescripto`, kept so existing data is found).
- `CORS_ORIGINS`: allowed frontend origins, comma separated (for example `https://clinic.example.com`). Required in production. If empty, only localhost dev origins work.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`: admin login. Make the hash with
  `node -e "console.log(require('bcrypt').hashSync('YOUR_PASSWORD',10))"`.
  `ADMIN_PASSWORD` (plain text) still works as a fallback, but the hash is preferred.
- `CLOUDINARY_*`: image uploads (doctor photos, patient photos).
- `STRIPE_SECRET_KEY`: online payment, optional.

## Creating the first receptionist

Receptionist accounts can only be created by the admin. Log in as admin to get a token, then call:

```bash
curl -X POST http://localhost:4000/api/staff/register \
  -H "Content-Type: application/json" -H "atoken: <ADMIN_TOKEN>" \
  -d '{"name":"Sara","email":"sara@example.com","password":"a-strong-password","phone":"0100000000","branchId":"<BRANCH_ID>"}'
```

## Security notes

- Login tokens expire (patients 7 days, doctors, receptionists and admin 1 day).
- Login and register routes are rate limited (20 attempts per 15 minutes per IP).
- Request fields on login and register must be plain strings (blocks NoSQL injection).
- Uploads: JPG, PNG or WEBP only, up to 5 MB.
- Access to medical records is checked per patient and per branch.
- CORS only allows the origins in `CORS_ORIGINS`.
- Errors returned to clients are generic; details are only in the server log.
- A doctor cannot be double booked: slots are reserved atomically and a unique index blocks two approved appointments at the same time.

## Tests and CI

```bash
cd backend && npm test          # quick unit tests (auth, roles, validation, CORS, errors)
cd backend && npm run test:e2e  # full end-to-end test on a throwaway in-memory MongoDB (downloads a MongoDB binary on first run)
cd frontend && npm run build
```

GitHub Actions runs both on every push to `main` and on pull requests.

## Deployment

- **Frontend (Vercel):** `frontend/vercel.json` handles SPA routing and `/api/*` proxying via `frontend/api/proxy.js`. Set `BACKEND_URL` in Vercel Project Settings -> Environment Variables if using your own backend.
- **Backend (Render Blueprint):** `render.yaml` at the repo root configures `clinova-backend` (`npm install` -> `npm start`). In Render, choose **New -> Blueprint**, connect this repository, and fill in `MONGODB_URI`, `ADMIN_PASSWORD_HASH`, and `CLOUDINARY_*`.
- **Seed Database:** Run `cd backend && npm run seed` (with `MONGODB_URI` set in `backend/.env`) to create branches, clinic settings (`EGP`, InstaPay/Vodafone Cash), 6 doctors, 2 receptionists, and a demo patient (`Clinova@2026` default password, override with `SEED_DEFAULT_PASSWORD`).

## License

MIT. Based on an open source hospital management template by Niraj Kumar (see `LICENSE.md`).

---

## Developer & Contact

- **Name:** Mustafa Mahmoud
- **Portfolio:** https://mustafa-mahmoud.vercel.app/
- **GitHub:** https://github.com/mustafaelzoghby
- **Email:** mustafaelzoghby7@gmail.com
- **Phone:** 01063636663
- **WhatsApp / Phone:** +20 109 342 1310
