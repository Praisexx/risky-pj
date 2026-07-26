/**
 * Fingerprint capture abstraction.
 *
 * Two modes, selected by SCANNER_MODE below. This must match the backend's
 * SCANNER_MODE env var.
 *
 * ── 'mock' (default, no hardware) ────────────────────────────────────────
 *   Simulates a scan and returns a deterministic template string per email,
 *   so the same "person" always produces a matching template. Good enough to
 *   demo and test the full enroll/login flow before hardware is set up.
 *
 * ── 'libfprint' (real DigitalPersona U.are.U 4500 on Linux) ──────────────
 *   A browser cannot talk to a USB reader, and libfprint matches on-device,
 *   so the *backend* drives the reader (via the local Python helper,
 *   fingerprint-helper/fp_helper.py). There is nothing for the browser to
 *   capture: this function just returns a sentinel and the real "place your
 *   finger" happens during the subsequent backend request, while the scanner
 *   UI shows "Reading fingerprint…". The backend ignores this value.
 *
 * To go live: start fp_helper.py, set SCANNER_MODE='libfprint' here AND set
 * SCANNER_MODE=libfprint in the backend .env.
 */

export const SCANNER_MODE = 'libfprint'; // 'mock' | 'libfprint'

const MOCK_SCAN_DELAY_MS = 1400;

// Sentinel returned in libfprint mode; the backend drives the real capture.
export const DEVICE_CAPTURE = null;

export async function captureFingerprint(identityHint) {
  if (SCANNER_MODE === 'libfprint') {
    // No client-side capture — the backend + helper own the real scan.
    return DEVICE_CAPTURE;
  }

  // mock mode: simulate scan latency, return a deterministic per-identity
  // template so one "finger" always reproduces a matching read.
  await new Promise((resolve) => setTimeout(resolve, MOCK_SCAN_DELAY_MS));
  const normalized = (identityHint || 'anonymous').trim().toLowerCase();
  return `mock-template::${normalized}`;
}
