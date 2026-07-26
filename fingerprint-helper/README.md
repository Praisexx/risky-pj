# Fingerprint Helper (DigitalPersona U.are.U 4500 · Linux)

A tiny localhost-only HTTP service that bridges the NestJS backend to the
physical fingerprint reader via **libfprint** (the `uru4000` driver, which
supports the U.are.U 4000/4000B/**4500**).

## Why it exists

A web browser can't access a USB reader, and libfprint performs fingerprint
**matching on the device** — you can't match a live finger against a one-way
hash the way you do a password. So the backend delegates capture and
verification to this helper. Enrolled templates are stored in the backend
database and passed back here at login time to compare against a live finger.

```
Enroll:  browser →(JWT) backend /auth/fingerprint/enroll
                 → helper POST /capture/enroll  → base64 template → stored in DB
Login:   browser → backend /auth/fingerprint-login {email}
                 → helper POST /verify {template} → live scan + on-device match
                 → matched? → backend issues JWT
```

## Requirements

Already present on this Fedora machine:

- `libfprint` (>= 1.94) and its `FPrint-2.0` GObject typelib
- `python3-gobject` (`gi`)

Verify: `python3 -c "import gi; gi.require_version('FPrint','2.0'); from gi.repository import FPrint; print('ok')"`

## One-time setup: USB permissions

So the helper can open the reader without running as root:

```bash
sudo cp 60-fingerprint-uru4500.rules /etc/udev/rules.d/
sudo udevadm control --reload-rules && sudo udevadm trigger
# then unplug and replug the reader
```

If `fprintd` grabs the device (you'll see an "open failed / busy" error), stop it:

```bash
sudo systemctl stop fprintd
```

## Run

```bash
python3 fp_helper.py
# listens on http://127.0.0.1:8891
```

Check it and whether the reader is detected:

```bash
curl -s http://127.0.0.1:8891/health
# { "ok": true, "deviceDetected": true, "deviceName": "...", "driver": "uru4000" }
```

Env overrides: `FP_HELPER_HOST` (default `127.0.0.1`), `FP_HELPER_PORT` (default `8891`).

## Going live

1. Start this helper (with the reader plugged in and permissions installed).
2. Set `SCANNER_MODE=libfprint` in `backend/.env`.
3. Set `SCANNER_MODE = 'libfprint'` in `frontend/src/services/scannerService.js`.
4. Restart the backend. Existing mock enrollments won't verify against real
   fingers — affected students just re-enroll.

## Endpoints

| Method | Path             | Body                | Returns                         |
|--------|------------------|---------------------|---------------------------------|
| GET    | `/health`        | —                   | `{ ok, deviceDetected, deviceName, driver }` |
| POST   | `/capture/enroll`| —                   | `{ template }` (base64)         |
| POST   | `/verify`        | `{ template }`      | `{ matched: bool }`             |

Expected device problems (no reader, busy, timeout, corrupt template) return
HTTP 503 with a human-readable `{ "error": "..." }` the backend surfaces to the UI.

## Security notes (school-project scope)

- Bind to localhost only (default). Don't expose this port on the network.
- The `template` is a fingerprint **minutiae template**, never a raw image, but
  it is still biometric data — protect the backend DB and this channel.
- Real matching uses libfprint's built-in threshold; there is no exact-match
  and no bcrypt here (that only applied to the mock's deterministic strings).
