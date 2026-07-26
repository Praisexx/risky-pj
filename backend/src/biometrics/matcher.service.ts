import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';

export type ScannerMode = 'mock' | 'libfprint';

/**
 * Bridges the app to the fingerprint reader, in one of two modes (SCANNER_MODE):
 *
 *  - 'mock'      Development default. The mock frontend scanner returns a
 *                deterministic per-email string; we bcrypt-hash it at enrollment
 *                and exact-match against it. No hardware involved.
 *
 *  - 'libfprint' Real DigitalPersona U.are.U 4500 on Linux. A browser can't
 *                touch USB and libfprint matches on-device, so capture and
 *                verification are delegated to a local Python helper
 *                (fingerprint-helper/fp_helper.py) over localhost HTTP. Enrolled
 *                templates are stored centrally in our DB and shipped to the
 *                helper at login for comparison against a live finger.
 */
@Injectable()
export class MatcherService {
  private readonly logger = new Logger(MatcherService.name);
  readonly mode: ScannerMode;
  private readonly helperUrl: string;

  constructor(private readonly config: ConfigService) {
    const mode = this.config.get<string>('SCANNER_MODE');
    this.mode = mode === 'libfprint' ? 'libfprint' : 'mock';
    this.helperUrl = (
      this.config.get<string>('FINGERPRINT_HELPER_URL') || 'http://127.0.0.1:8891'
    ).replace(/\/$/, '');
    this.logger.log(`Fingerprint matcher running in '${this.mode}' mode`);
  }

  // ---- mock mode: deterministic template string, exact bcrypt match --------

  async hash(template: string): Promise<string> {
    return bcrypt.hash(template, 10);
  }

  async compareMock(liveTemplate: string, storedHash: string): Promise<boolean> {
    return bcrypt.compare(liveTemplate, storedHash);
  }

  // ---- libfprint mode: real device via the local Python helper -------------

  /** Runs a full enrollment cycle on the reader; returns a base64 template. */
  async captureEnroll(): Promise<string> {
    const data = await this.callHelper('/capture/enroll', {}, 90_000);
    if (!data.template) {
      throw new ServiceUnavailableException('Scanner returned no fingerprint template');
    }
    return data.template as string;
  }

  /** Captures a live finger and compares it against a stored template. */
  async verifyLive(template: string): Promise<boolean> {
    const data = await this.callHelper('/verify', { template }, 45_000);
    return !!data.matched;
  }

  private async callHelper(
    path: string,
    body: Record<string, unknown>,
    timeoutMs: number,
  ): Promise<any> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${this.helperUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // The helper returns a human-readable `error` for expected device
        // conditions (no reader, busy, timeout) — surface it as-is.
        throw new ServiceUnavailableException(
          data.error || `Fingerprint helper error (${res.status})`,
        );
      }
      return data;
    } catch (err: any) {
      if (err instanceof ServiceUnavailableException) throw err;
      if (err?.name === 'AbortError') {
        throw new ServiceUnavailableException('Fingerprint scan timed out — please try again');
      }
      this.logger.error(`Helper call ${path} failed: ${err?.message}`);
      throw new ServiceUnavailableException(
        'Cannot reach the fingerprint scanner service. Is fp_helper.py running?',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
