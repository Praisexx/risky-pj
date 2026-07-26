import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { api } from '../services/api';
import FingerprintScanner from '../components/FingerprintScanner';

export default function EnrollPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { accessToken } = useAuth();
  const email = location.state?.email;

  const handleCapture = async (template) => {
    try {
      await api.enrollFingerprint({ accessToken, template });
      setTimeout(() => navigate('/dashboard'), 900);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="center-page">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="brand-mark" style={{ justifyContent: 'center' }}>
          <span className="dot" />
          <span>NAU E-Learning Portal</span>
        </div>
        <h1 className="page-title">Enroll your fingerprint</h1>
        <p className="page-subtitle">
          Place your finger on the scanner to enable fingerprint login for
          future visits — no more typing your password every time.
        </p>

        <FingerprintScanner identityHint={email} onCapture={handleCapture} />

        <p style={{ marginTop: 28 }}>
          <button className="btn-link" onClick={() => navigate('/dashboard')}>
            Skip for now
          </button>
        </p>
      </div>
    </div>
  );
}
