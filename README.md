# Fingerprint-Based E-Learning Login System

A school project demonstrating fingerprint (biometric) authentication for an
e-learning platform, using an external USB fingerprint scanner, built with:

- **Backend:** NestJS + TypeORM (SQLite) + JWT
- **Frontend:** React (Vite) web app
- **Fingerprint capture:** external USB scanner (target hardware: **DigitalPersona
  U.are.U 4500**, driven on Linux via libfprint) — ships in **mock mode** so the
  whole system runs and demos today, with a real-hardware path ready to switch on.

The app supports two scanner modes via `SCANNER_MODE` (see
[`fingerprint-helper/`](fingerprint-helper/)):

- **`mock`** (default) — no hardware; a deterministic per-email template drives
  the full enroll → login flow for demos and testing.
- **`libfprint`** — the real U.are.U 4500 on Linux. Because a browser can't touch
  USB and libfprint matches on-device, a small local Python helper
  (`fingerprint-helper/fp_helper.py`) drives the reader; the NestJS backend calls
  it to capture and verify.

## How the authentication works

Real fingerprint template extraction and (eventually) matching happens via
the scanner's own SDK — this project doesn't try to reimplement fingerprint
recognition itself.

1. **Register** — student creates an account with email/password (bcrypt
   hashed server-side).
2. **First login** — normal password login, returns a JWT.
3. **Enroll fingerprint** — right after first login, the web app prompts a
   scan at the reader. In mock mode the backend stores a bcrypt hash of the
   template; in libfprint mode it stores the serialized minutiae template
   (never a raw fingerprint image) so the device can match against it later.
4. **Everyday login** — student enters their email at the kiosk and scans their
   finger. In mock mode the template is exact-matched against the stored hash;
   in libfprint mode the live finger is compared **on the device** against the
   stored template (probabilistic threshold match). A match issues a fresh JWT
   — no password typed again.

## Project structure

```
fingerprint-elearning/
├── backend/    NestJS API
└── frontend/   React (Vite) web app
```

## Running the backend

```bash
cd backend
npm install
npm run start:dev
```

Runs on `http://localhost:3000`. Uses SQLite (auto-created, gitignored) — no
separate database server needed. Demo courses are seeded automatically on
first run.

Change `JWT_SECRET` in `backend/.env` before using this anywhere beyond your
own machine/school demo.

### Key endpoints
| Method | Path                     | Auth | Purpose                              |
|--------|--------------------------|------|----------------------------------------|
| POST   | /auth/register           | none | Create student account                 |
| POST   | /auth/login              | none | Password login → JWT                   |
| POST   | /auth/fingerprint/enroll | JWT  | Store a fingerprint template           |
| POST   | /auth/fingerprint-login  | none | Fingerprint template → JWT             |
| GET    | /courses                 | JWT  | List courses                           |

## Running the frontend

```bash
cd frontend
npm install
npm run dev
```

Opens at `http://localhost:5173`. It talks to the backend at
`http://localhost:3000` by default — change `API_BASE_URL` in
`src/services/api.js` if your backend runs elsewhere.

## Mock scanner mode (works today, no hardware needed)

`frontend/src/services/scannerService.js` currently simulates a scan: it
waits ~1.4s (to feel like a real capture) and returns a template string
that's always the same for a given email, so the whole enroll → login flow
works correctly for demos and testing.

## Wiring up the real scanner (DigitalPersona U.are.U 4500)

The hardware path is already implemented — see
[`fingerprint-helper/README.md`](fingerprint-helper/README.md) for full setup.
In short:

1. Install USB permissions (`fingerprint-helper/60-fingerprint-uru4500.rules`)
   and start the helper: `python3 fingerprint-helper/fp_helper.py`.
2. Confirm the reader: `curl http://127.0.0.1:8891/health`.
3. Set `SCANNER_MODE=libfprint` in `backend/.env` **and** `SCANNER_MODE =
   'libfprint'` in `frontend/src/services/scannerService.js`, then restart the
   backend.

No screen or endpoint changes are needed — the mode switch is fully handled in
`scannerService.js` (frontend), `MatcherService` + `BiometricsService`
(backend), and the helper. Mock enrollments don't carry over to real hardware,
so affected students simply re-enroll.

## Pushing this to your own GitHub repo

```bash
cd fingerprint-elearning
git init
git add .
git commit -m "Initial commit: fingerprint e-learning login system"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

## Suggested report structure

1. **Introduction** — problem (password fatigue, exam impersonation risk),
   objectives, scope
2. **Literature Review** — existing e-learning auth methods, biometric auth
   approaches (fingerprint vs OTP vs face), overview of fingerprint scanner
   technology (optical vs capacitive sensors)
3. **System Design** — architecture diagram (React app ↔ NestJS API ↔
   SQLite/Postgres ↔ USB scanner SDK), the enrollment/login sequence
   described above, ER diagram (User, FingerprintEnrollment, Course)
4. **Implementation** — screenshots of each screen + key code excerpts
5. **Testing** — sample test cases (register, wrong password, fingerprint
   login without enrollment, mismatched fingerprint, etc.)
6. **Conclusion & Recommendations** — note the mock-to-hardware migration
   path as a discussion point on system extensibility
