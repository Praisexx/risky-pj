#!/usr/bin/env python3
"""
Local fingerprint helper for the DigitalPersona U.are.U 4500 on Linux.

Why this exists
---------------
A web browser cannot talk to a USB fingerprint reader, and libfprint does the
actual fingerprint *matching* on the device itself (you can't match against a
one-way hash the way you can with a password). So this small localhost-only
HTTP service is the bridge: the NestJS backend calls it to capture and to
verify, and it drives the reader via libfprint (the `uru4000` driver, which
supports the U.are.U 4000/4000B/4500).

It stores nothing. Enrolled templates live in the backend's database; the
backend passes a template back here at login time so the device can compare a
live finger against it.

Endpoints (all localhost only)
------------------------------
  GET  /health          -> { ok, deviceDetected, deviceName, driver }
  POST /capture/enroll  -> { template }            (base64 serialized print)
  POST /verify          <- { template }
                        -> { matched: bool }

Requires: python3-gobject + libfprint typelib (already present on Fedora).
Run:      python3 fp_helper.py            (see README for udev/permissions)
"""

import base64
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import gi

gi.require_version("FPrint", "2.0")
from gi.repository import FPrint, GLib  # noqa: E402

HOST = os.environ.get("FP_HELPER_HOST", "127.0.0.1")
PORT = int(os.environ.get("FP_HELPER_PORT", "8891"))

# libfprint devices don't like concurrent access; serialize all device work.
_device_lock = threading.Lock()


class FingerprintError(Exception):
    """Raised for expected, user-facing device problems (no reader, busy, etc.)."""


# This machine also has a built-in Goodix reader; prefer the DigitalPersona
# U.are.U (uru4000 driver) so we never grab the wrong device.
_PREFERRED_DRIVERS = ("uru4000",)

# The FpContext owns the libusb connection and MUST outlive all device use — if
# it is garbage-collected while a device is open, device I/O (enroll/verify)
# segfaults. Keep one long-lived context for the whole process.
_ctx = None


def _context():
    global _ctx
    if _ctx is None:
        _ctx = FPrint.Context()
    _ctx.enumerate()
    return _ctx


def _select_device():
    """Return the best-matching reader, or None if no reader is present."""
    devices = _context().get_devices()
    if not devices:
        return None
    for dev in devices:
        if dev.get_driver() in _PREFERRED_DRIVERS:
            return dev
    for dev in devices:
        name = (dev.get_name() or "").lower()
        if "u.are.u" in name or "digitalpersona" in name or "digital persona" in name:
            return dev
    return devices[0]  # fall back to whatever is attached


def _open_device():
    """Select and open the fingerprint reader. Caller must close it."""
    device = _select_device()
    if device is None:
        raise FingerprintError(
            "No fingerprint reader detected. Is the U.are.U 4500 plugged in "
            "and are the udev permissions installed?"
        )
    try:
        device.open_sync()
    except GLib.Error as exc:
        # Most common cause: fprintd (or another process) already holds the device.
        raise FingerprintError(
            f"Could not open the reader ({exc.message}). If fprintd is running, "
            "try: systemctl stop fprintd"
        )
    return device


def _device_info():
    dev = _select_device()
    if dev is None:
        return {"deviceDetected": False, "deviceName": None, "driver": None}
    return {
        "deviceDetected": True,
        "deviceName": dev.get_name(),
        "driver": dev.get_driver(),
    }


def _enroll_progress(device, completed, print_, error, user_data):
    # Called after each of the ~5 finger presses libfprint asks for.
    if error is not None:
        print(f"[enroll] stage error: {error.message}", file=sys.stderr)
    else:
        print(f"[enroll] stage {completed} captured", file=sys.stderr)


def capture_enroll():
    """Run a full enrollment cycle and return the serialized print (base64)."""
    with _device_lock:
        device = _open_device()
        try:
            template = FPrint.Print.new(device)
            enrolled = device.enroll_sync(template, None, _enroll_progress, None)
            data = enrolled.serialize()  # GBytes-ish -> bytes in PyGObject
            return base64.b64encode(bytes(data)).decode("ascii")
        except GLib.Error as exc:
            raise FingerprintError(f"Enrollment failed: {exc.message}")
        finally:
            try:
                device.close_sync()
            except GLib.Error:
                pass


def verify(template_b64):
    """Capture a live finger and compare it against a stored template."""
    try:
        stored = FPrint.Print.deserialize(base64.b64decode(template_b64))
    except (GLib.Error, ValueError, TypeError):
        raise FingerprintError("Stored template is corrupt or not a libfprint print.")

    with _device_lock:
        device = _open_device()
        try:
            # verify_sync returns (match: bool, matched_print) via GI out-params.
            result = device.verify_sync(stored, None, None, None)
            matched = result[0] if isinstance(result, tuple) else bool(result)
            return bool(matched)
        except GLib.Error as exc:
            raise FingerprintError(f"Verification failed: {exc.message}")
        finally:
            try:
                device.close_sync()
            except GLib.Error:
                pass


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if not length:
            return {}
        try:
            return json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return {}

    def log_message(self, fmt, *args):
        # Keep stderr quiet-ish; still show one line per request.
        sys.stderr.write("[fp-helper] %s - %s\n" % (self.address_string(), fmt % args))

    def do_GET(self):
        if self.path == "/health":
            try:
                info = _device_info()
                self._send(200, {"ok": True, **info})
            except Exception as exc:  # noqa: BLE001
                self._send(200, {"ok": False, "error": str(exc)})
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self):
        try:
            if self.path == "/capture/enroll":
                self._send(200, {"template": capture_enroll()})
            elif self.path == "/verify":
                body = self._read_json()
                template = body.get("template")
                if not template:
                    self._send(400, {"error": "missing 'template'"})
                    return
                self._send(200, {"matched": verify(template)})
            else:
                self._send(404, {"error": "not found"})
        except FingerprintError as exc:
            # Expected device conditions -> 503 so the backend can surface a
            # clean "scanner unavailable / try again" message.
            self._send(503, {"error": str(exc)})
        except Exception as exc:  # noqa: BLE001
            sys.stderr.write(f"[fp-helper] unexpected: {exc}\n")
            self._send(500, {"error": "internal helper error"})


def main():
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    info = _device_info()
    status = (
        f"device: {info['deviceName']} (driver {info['driver']})"
        if info["deviceDetected"]
        else "no reader detected yet — plug in the U.are.U 4500"
    )
    print(f"Fingerprint helper listening on http://{HOST}:{PORT}  [{status}]")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down.")
        server.shutdown()


if __name__ == "__main__":
    main()
