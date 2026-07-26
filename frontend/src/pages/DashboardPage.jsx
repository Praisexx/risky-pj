import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { api } from '../services/api';
import './Dashboard.css';

export default function DashboardPage() {
  const { user, accessToken, logout } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!accessToken) {
      navigate('/login');
      return;
    }
    api
      .getCourses(accessToken)
      .then(setCourses)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [accessToken, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="dash-header">
        <div className="brand-mark" style={{ margin: 0 }}>
          <span className="dot" />
          <span>NAU E-Learning Portal</span>
        </div>
        <button className="logout-btn" onClick={handleLogout}>
          Log out
        </button>
      </header>

      <main className="dash-body">
        <h1>Welcome, {user?.fullName?.split(' ')[0] || 'student'}</h1>
        <p className="subtitle">Here are your enrolled courses this semester.</p>

        {loading && <p>Loading courses…</p>}
        {error && <div className="error-banner">{error}</div>}

        {!loading && !error && (
          <div className="course-grid">
            {courses.map((course) => (
              <div className="course-card" key={course.id}>
                <span className="course-code">{course.code}</span>
                <h3>{course.title}</h3>
                <p>{course.description}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
