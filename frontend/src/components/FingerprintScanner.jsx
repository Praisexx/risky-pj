import { useState } from 'react';
import { captureFingerprint } from '../services/scannerService';
import './Scanner.css';

const FingerprintIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <path d="M12 3a7 7 0 0 0-7 7c0 3.5-.5 6-2 8" />
    <path d="M12 3a7 7 0 0 1 7 7c0 1.5.1 2.7.3 3.7" />
    <path d="M8 21a13 13 0 0 0 1.5-6" />
    <path d="M5 14a10 10 0 0 0 .5 3" />
    <path d="M12 6.5A3.5 3.5 0 0 0 8.5 10c0 4-1 7.5-2.5 10" />
    <path d="M12 6.5a3.5 3.5 0 0 1 3.5 3.5c0 1.8.15 3.3.5 4.6" />
    <path d="M16 20c-.8-1.6-1.2-3-1.4-4.7" />
  </svg>
);

// status: 'idle' | 'scanning' | 'success' | 'fail'
export default function FingerprintScanner({ identityHint, onCapture, statusText }) {
  const [status, setStatus] = useState('idle');

  const runScan = async () => {
    if (status === 'scanning') return;
    setStatus('scanning');
    const template = await captureFingerprint(identityHint);
    const ok = await onCapture(template);
    setStatus(ok ? 'success' : 'fail');
    if (!ok) {
      setTimeout(() => setStatus('idle'), 1400);
    }
  };

  const defaultLabel = {
    idle: 'Tap to scan fingerprint',
    scanning: 'Reading fingerprint…',
    success: 'Fingerprint verified',
    fail: 'No match — try again',
  }[status];

  return (
    <div className="scanner-wrap">
      <div
        className={`scanner-ring ${status}`}
        role="button"
        tabIndex={0}
        onClick={runScan}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && runScan()}
      >
        {status === 'scanning' && <div className="scan-sweep" />}
        <FingerprintIcon />
      </div>
      <div className={`scan-status ${status}`}>{statusText || defaultLabel}</div>
    </div>
  );
}
