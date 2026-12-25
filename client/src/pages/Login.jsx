import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { user, isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isExpired = new URLSearchParams(location.search).get('expired');

  useEffect(() => {
    if (isExpired === 'true') {
      navigate('/login', {
        replace: true,
        state: location.state,
      });
    }
  }, [isExpired, navigate, location.state]);

  const rawFrom = location.state?.from?.pathname;
  const invalidRedirects = ['/login', '/register', '/admin-login', '/admin-register', '/logout'];
  const from = (rawFrom && !invalidRedirects.includes(rawFrom)) ? rawFrom : '/';

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, user, from, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setLoading(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Login failed. Please check your credentials.'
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
        background: 'linear-gradient(135deg, #f7f9fc 0%, #eef3f8 100%)',
        padding: '24px',
      }}
    >
      <div
        className="card animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '460px',
          border: '1px solid var(--border, #dbe5ef)',
          borderRadius: '24px',
          boxShadow: '0 25px 60px rgba(37, 56, 124, 0.16)',
          overflow: 'hidden',
          backgroundColor: '#ffffff',
        }}
      >
        {/* Brand accent line */}
        <div
          style={{
            height: '6px',
            background: 'linear-gradient(90deg, #003c52, #03704e)',
          }}
        />

        <div
          className="card-body"
          style={{
            padding: '38px 42px 32px',
          }}
        >
          {/* Company Branding */}
          <div
            style={{
              textAlign: 'center',
              marginBottom: '28px',
            }}
          >
            <img
              src="/swayam-solutions-logo.png"
              alt="Swayam Solutions"
              width={75}
              height={75}
              decoding="async"
              style={{
                width: '75px',
                height: '75px',
                objectFit: 'contain',
                margin: '0 auto 12px',
                display: 'block',
              }}
            />

            <h2
              style={{
                fontSize: '22px',
                fontWeight: 700,
                color: '#003c52',
                marginBottom: '18px',
              }}
            >
              Swayam Solutions
            </h2>

            <h1
              style={{
                fontSize: '29px',
                fontWeight: 700,
                color: '#003c52',
                lineHeight: 1.25,
                marginBottom: '8px',
              }}
            >
              KnowledgeHub
            </h1>

            <p
              style={{
                fontSize: '14px',
                color: '#5b6577',
                lineHeight: 1.5,
              }}
            >
              Centralized Learning &amp; Knowledge Management
            </p>
          </div>

          {isExpired === 'true' && (
            <div
              className="alert alert-warning"
              style={{ fontSize: '0.85rem' }}
            >
              Your session has expired. Please sign in again.
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div
              className="form-group"
              style={{ marginBottom: '22px' }}
            >
              <label className="form-label">Email Address</label>

              <div style={{ position: 'relative' }}>
                <Mail
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '15px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#003c52',
                    pointerEvents: 'none',
                  }}
                />

                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  style={{
                    height: '50px',
                    paddingLeft: '45px',
                    borderRadius: '11px',
                    backgroundColor: '#ffffff',
                  }}
                  required
                />
              </div>
            </div>

            {/* Password with Show/Hide */}
            <div
              className="form-group"
              style={{ marginBottom: '28px' }}
            >
              <label className="form-label">Password</label>

              <div style={{ position: 'relative' }}>
                <Lock
                  size={18}
                  style={{
                    position: 'absolute',
                    left: '15px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#003c52',
                    pointerEvents: 'none',
                    zIndex: 1,
                  }}
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  style={{
                    height: '50px',
                    paddingLeft: '45px',
                    paddingRight: '75px',
                    borderRadius: '11px',
                    backgroundColor: '#ffffff',
                  }}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: '#003c52',
                    fontWeight: 600,
                    cursor: 'pointer',
                    zIndex: 1,
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{
                width: '100%',
                height: '52px',
                marginBottom: '26px',
                borderRadius: '12px',
                fontSize: '16px',
              }}
              disabled={loading}
            >
              {loading ? (
                'Signing in...'
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Registration Link */}
          <div
            style={{
              textAlign: 'center',
              fontSize: '14px',
              color: '#5b6577',
              borderTop: '1px solid #dbe5ef',
              paddingTop: '22px',
              marginBottom: '22px',
            }}
          >
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              style={{
                color: '#003c52',
                fontWeight: 700,
              }}
            >
              Register here
            </Link>
          </div>

          {/* Company Footer */}
          <div
            style={{
              textAlign: 'center',
              fontSize: '13px',
              color: '#5b6577',
            }}
          >
            Developed by{' '}
            <strong style={{ color: '#003c52' }}>
              Swayam Solutions
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}