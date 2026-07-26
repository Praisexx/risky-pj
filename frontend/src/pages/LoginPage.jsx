import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../services/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await api.login({ email, password });
      setSession(result.accessToken, result.user);
      if (result.fingerprintEnrolled) {
        navigate('/dashboard');
      } else {
        navigate('/enroll', { state: { email } });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="brand-mark">
          <span className="dot" />
          <span>NAU E-Learning Portal</span>
        </div>
        <h1 className="page-title">Log in</h1>
        <p className="page-subtitle">
          Enter your student credentials. You'll be able to switch to
          fingerprint login at the scanner afterward.
        </p>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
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
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <div className="divider-row">or</div>

        <Link to="/scan" className="btn-link" style={{ display: 'block', textAlign: 'center' }}>
          Log in with fingerprint instead
        </Link>
        <p style={{ textAlign: 'center', marginTop: 18 }}>
          <Link to="/register" className="btn-link">
            Don't have an account? Register
          </Link>
        </p>
      </div>
    </div>
  );
}
