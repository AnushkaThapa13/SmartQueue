import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { setAuthToken } from '../utils/authStorage';

function extractRole(data, token) {
  const fromBody = data?.role || data?.user?.role;
  if (fromBody) return String(fromBody).toUpperCase();

  // Fallback: decode role claim from JWT payload if backend only returns { token }
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const claim = payload?.role || payload?.roles?.[0] || payload?.authorities?.[0];
    if (claim) return String(claim).replace(/^ROLE_/, '').toUpperCase();
  } catch {
    // ignore decode errors
  }

  return 'STUDENT';
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await axiosInstance.post('/auth/login', { email, password });
      const jwt = data?.token || data?.accessToken || data?.access_token || data?.authToken || data?.jwt;

      if (!jwt) {
        setError('Login succeeded, but no token was returned by the server.');
        return;
      }

      const role = extractRole(data, jwt);
      setAuthToken(jwt);

      if (data?.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        localStorage.setItem('user', JSON.stringify({ email, role }));
      }

      if (role === 'STAFF') {
        navigate('/staff', { replace: true });
      } else if (role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/student', { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Invalid email or password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f9fafb',
        padding: 16,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 10,
          padding: 28,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 24 }}>SmartQueue Sign In</h2>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: '#6b7280' }}>
            Sign in to join queues, book appointments, or manage counters.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label
              htmlFor="email"
              style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 6 }}
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@smartqueue.edu"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 6,
                border: '1px solid #d1d5db',
                fontSize: 14,
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ marginBottom: 18 }}>
            <label
              htmlFor="password"
              style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 6 }}
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 6,
                border: '1px solid #d1d5db',
                fontSize: 14,
                boxSizing: 'border-box',
              }}
            />
          </div>

          {error && (
            <div
              style={{
                marginBottom: 14,
                padding: '8px 12px',
                borderRadius: 6,
                background: '#fef2f2',
                color: '#b91c1c',
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '10px 16px',
              borderRadius: 6,
              border: 'none',
              background: '#111827',
              color: '#ffffff',
              fontSize: 14,
              fontWeight: 500,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid #e5e7eb',
            fontSize: 12,
            color: '#6b7280',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Demo Accounts</div>
          <div>Student: student@smartqueue.edu / Student@123</div>
          <div>Staff: staff@smartqueue.edu / Staff@123</div>
          <div>Admin: admin@smartqueue.edu / Admin@123</div>
        </div>

        <p style={{ marginTop: 16, marginBottom: 0, textAlign: 'center', fontSize: 14 }}>
          <Link to="/" style={{ color: '#111827', textDecoration: 'underline' }}>
            Back to Public Queue Board
          </Link>
        </p>
      </div>
    </div>
  );
}