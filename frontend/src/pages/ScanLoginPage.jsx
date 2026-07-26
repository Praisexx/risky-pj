import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';
import FingerprintScanner from '../components/FingerprintScanner';

export default function ScanLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);

  const handleCapture = async (template) => {
    setError(null);
    try {
      const result = await api.fingerprintLogin({ email, template });
      setSession(result.accessToken, result.user);
      setTimeout(() => navigate('/dashboard'), 600);
      return true;
    } catch (err) {
      setError(err.message);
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
        <h1 className="page-title">Fingerprint login</h1>
        <p className="page-subtitle">
          Enter your student email, then scan your fingerprint at the reader.
        </p>

        {error && <div className="error-banner">{error}</div>}

        {!ready ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) setReady(true);
            }}
          >
            <div className="field" style={{ textAlign: 'left' }}>
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <button className="btn-primary" type="submit">
              Continue
            </button>
          </form>
        ) : (
          <>
            <FingerprintScanner identityHint={email} onCapture={handleCapture} />
            <p style={{ marginTop: 20 }}>
              <button className="btn-link" onClick={() => setReady(false)}>
                Use a different email
              </button>
            </p>
          </>
        )}

        <p style={{ textAlign: 'center', marginTop: 18 }}>
          <Link to="/login" className="btn-link">
            Use password instead
          </Link>
        </p>
      </div>
    </div>
  );
}
