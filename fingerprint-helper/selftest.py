#!/usr/bin/env python3
"""
Standalone hardware self-test for the U.are.U 4500 — no backend involved.

Mirrors the real flow: enroll a finger, serialize the print to base64 (what the
backend stores), deserialize it, then verify a fresh scan against it.

Run:  python3 selftest.py
Follow the reader's LED / prompts and scan the SAME finger throughout.
"""
import base64
import sys

import gi

gi.require_version("FPrint", "2.0")
from gi.repository import FPrint, GLib  # noqa: E402


def log(msg):
    print(msg, flush=True)


# The FpContext owns the libusb connection; it MUST outlive all device use, or
# device I/O (enroll/verify) segfaults. Keep it in a module global.
_CTX = None


def open_device():
    global _CTX
    _CTX = FPrint.Context()
    _CTX.enumerate()
    devs = [d for d in _CTX.get_devices() if d.get_driver() == "uru4000"] or _CTX.get_devices()
    if not devs:
        log("FAIL: no reader detected")
        sys.exit(2)
    d = devs[0]
    log(f"Device: {d.get_driver()} | {d.get_name()}")
    d.open_sync()
    return d


def enroll_progress(device, completed, print_, error, user_data):
    if error is not None:
        log(f"  ...stage error: {error.message}")
    else:
        log(f"  ...captured scan {completed} (lift and place your finger again)")


def main():
    d = open_device()
    try:
        nb = d.get_nr_enroll_stages()
        log(f"\n[ENROLL] Place your finger on the reader ~{nb} times (lift between each).")
        template = FPrint.Print.new(d)
        enrolled = d.enroll_sync(template, None, enroll_progress, None)
        log("[ENROLL] done.")

        # Round-trip through base64, exactly as the backend stores/loads it.
        raw = bytes(enrolled.serialize())
        b64 = base64.b64encode(raw).decode("ascii")
        log(f"[SERIALIZE] template ok — {len(b64)} base64 chars")
        stored = FPrint.Print.deserialize(base64.b64decode(b64))
        log("[DESERIALIZE] template reloaded ok")

        log("\n[VERIFY] Now scan the SAME finger once...")
        result = {"matched": None, "err": None}

        def match_cb(*args):
            # FpMatchCb: (device, match_print, print, user_data, error) — parse defensively
            match_print = args[1] if len(args) > 1 else None
            for a in args:
                if isinstance(a, GLib.Error):
                    result["err"] = a.message
            result["matched"] = match_print is not None

        ret = d.verify_sync(stored, None, match_cb, None)
        # Prefer the callback result; fall back to the return value/out-params.
        matched = result["matched"]
        if matched is None:
            if isinstance(ret, tuple):
                matched = bool(ret[0])
            else:
                matched = bool(ret)

        if result["err"]:
            log(f"[VERIFY] error: {result['err']}")
        log(f"\nRESULT: match = {matched}")
        log("SUCCESS ✅  (same finger matched its enrolled template)"
            if matched else
            "MISMATCH ❌  (finger did not match — was it the same finger?)")
    except GLib.Error as e:
        log(f"\nFAIL (GLib.Error): {e.message}")
        sys.exit(1)
    finally:
        try:
            d.close_sync()
        except GLib.Error:
            pass


if __name__ == "__main__":
    main()
