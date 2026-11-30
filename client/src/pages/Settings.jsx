import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Key,
  Database,
  LogOut,
  AlertCircle,
  CheckCircle,
  Save,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import api from '../services/api';

export function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // System and database health information
  const [systemHealth, setSystemHealth] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function checkHealth() {
      try {
        const res = await api.get('/health');

        if (isMounted) {
          setSystemHealth(res.data);
        }
      } catch {
        if (isMounted) {
          setSystemHealth({ status: 'offline' });
        }
      }
    }

    checkHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 6) {
      setPasswordError(
        'New password must be at least 6 characters long.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setChangingPassword(true);

    try {
      await authService.changePassword(currentPassword, newPassword);

      setPasswordSuccess('Password has been updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || 'Failed to update password.'
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isOnline = systemHealth?.status === 'online';
  const connectionLabel = systemHealth
    ? systemHealth.database?.status || (isOnline ? 'Online' : 'Offline')
    : 'Checking...';

  const sectionHeaderStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
    paddingBottom: '1rem',
    marginBottom: '1.5rem',
    borderBottom: '1px solid var(--border, #dbe5ef)',
  };

  const sectionTitleStyle = {
    margin: 0,
    fontSize: '1.1rem',
    fontWeight: 700,
    color: 'var(--text, #003c52)',
  };

  const metadataLabelStyle = {
    display: 'block',
    marginBottom: '0.3rem',
    fontSize: '0.75rem',
    fontWeight: 600,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    color: 'var(--text-muted, #5b6577)',
  };

  const metadataValueStyle = {
    color: 'var(--text, #003c52)',
    fontSize: '0.95rem',
    fontWeight: 600,
    overflowWrap: 'anywhere',
  };

  const healthRowStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '0.75rem',
    padding: '0.85rem 0',
    borderBottom: '1px solid var(--border, #dbe5ef)',
    fontSize: '0.875rem',
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        width: '100%',
        maxWidth: '840px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        paddingBottom: '2rem',
      }}
    >
      {/* Page Header */}
      <div>
        <h1
          style={{
            margin: 0,
            color: 'var(--text, #003c52)',
            fontSize: 'clamp(1.5rem, 3vw, 1.85rem)',
            fontWeight: 700,
            letterSpacing: '-0.025em',
          }}
        >
          Settings &amp; Account
        </h1>

        <p
          style={{
            margin: '0.45rem 0 0',
            fontSize: '0.9rem',
            lineHeight: 1.6,
            color: 'var(--text-muted, #5b6577)',
          }}
        >
          Manage your personal profile, credentials, and system diagnostics.
        </p>
      </div>

      {/* Profile Information */}
      <section
        className="card"
        style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}
      >
        <div style={sectionHeaderStyle}>
          <User
            size={20}
            color="var(--primary, #003c52)"
            aria-hidden="true"
          />
          <h2 style={sectionTitleStyle}>User Profile</h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
            gap: '1.5rem',
          }}
        >
          <div>
            <span style={metadataLabelStyle}>Full Name</span>
            <div style={metadataValueStyle}>{user?.name || '—'}</div>
          </div>

          <div>
            <span style={metadataLabelStyle}>Email Address</span>
            <div style={{ ...metadataValueStyle, fontWeight: 500 }}>
              {user?.email || '—'}
            </div>
          </div>

          <div>
            <span style={metadataLabelStyle}>Account Identifier</span>
            <div
              style={{
                ...metadataValueStyle,
                fontSize: '0.85rem',
                fontFamily: 'monospace',
                fontWeight: 500,
              }}
            >
              {user?.id || '—'}
            </div>
          </div>
        </div>
      </section>

      {/* Change Password */}
      <section
        className="card"
        style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}
      >
        <div style={sectionHeaderStyle}>
          <Key
            size={20}
            color="var(--primary, #003c52)"
            aria-hidden="true"
          />
          <h2 style={sectionTitleStyle}>Security &amp; Password</h2>
        </div>

        {passwordError && (
          <div
            className="alert alert-error"
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle
              size={17}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: 2 }}
            />
            <span>{passwordError}</span>
          </div>
        )}

        {passwordSuccess && (
          <div
            className="alert alert-success"
            role="status"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem',
              marginBottom: '1rem',
            }}
          >
            <CheckCircle
              size={17}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: 2 }}
            />
            <span>{passwordSuccess}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="current-password">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              placeholder="Enter current password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="form-input"
              required
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
              gap: '0 1rem',
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="new-password">
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                placeholder="At least 6 characters"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input"
                minLength={6}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-password">
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                placeholder="Re-enter new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="form-input"
                minLength={6}
                required
              />
            </div>
          </div>

          <div style={{ marginTop: '0.5rem' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={changingPassword}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                opacity: changingPassword ? 0.7 : 1,
                cursor: changingPassword ? 'not-allowed' : 'pointer',
              }}
            >
              <Save size={16} aria-hidden="true" />
              <span>
                {changingPassword ? 'Updating Password...' : 'Update Password'}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* System Diagnostics and Database Status */}
      <section
        className="card"
        style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}
      >
        <div style={sectionHeaderStyle}>
          <Database
            size={20}
            color="var(--accent, #03704e)"
            aria-hidden="true"
          />
          <h2 style={sectionTitleStyle}>Database &amp; System Health</h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={healthRowStyle}>
            <span style={{ color: 'var(--text-muted, #5b6577)' }}>
              Database Engine
            </span>
            <strong style={{ color: 'var(--text, #003c52)' }}>
              {systemHealth?.database?.database || 'PostgreSQL'}
            </strong>
          </div>

          <div style={healthRowStyle}>
            <span style={{ color: 'var(--text-muted, #5b6577)' }}>
              Connection Status
            </span>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 600,
                color: systemHealth
                  ? isOnline
                    ? 'var(--accent, #03704e)'
                    : 'var(--danger, #dc2626)'
                  : 'var(--text-muted, #5b6577)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  backgroundColor: systemHealth
                    ? isOnline
                      ? 'var(--accent, #03704e)'
                      : 'var(--danger, #dc2626)'
                    : 'var(--warning, #d97706)',
                }}
              />
              {connectionLabel}
            </span>
          </div>

          <div style={healthRowStyle}>
            <span style={{ color: 'var(--text-muted, #5b6577)' }}>
              API Version
            </span>
            <strong style={{ color: 'var(--text, #003c52)' }}>
              {systemHealth?.version || '1.0.0'}
            </strong>
          </div>

          <div
            style={{
              ...healthRowStyle,
              borderBottom: 'none',
            }}
          >
            <span style={{ color: 'var(--text-muted, #5b6577)' }}>
              Storage Mode
            </span>
            <strong
              style={{
                color: 'var(--text, #003c52)',
                textAlign: 'right',
              }}
            >
              Local Filesystem (Prepared for S3)
            </strong>
          </div>
        </div>
      </section>

      {/* Logout Action */}
      <section
        className="card"
        style={{
          padding: 'clamp(1.25rem, 4vw, 1.5rem) clamp(1.25rem, 4vw, 2rem)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <ShieldCheck
            size={20}
            color="var(--text-muted, #5b6577)"
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: 2 }}
          />

          <div>
            <h3
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--text, #003c52)',
                margin: '0 0 0.35rem',
              }}
            >
              End Session
            </h3>

            <p
              style={{
                fontSize: '0.85rem',
                lineHeight: 1.5,
                color: 'var(--text-muted, #5b6577)',
                margin: 0,
              }}
            >
              Safely log out of your KnowledgeHub account on this device.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-outline-danger"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <LogOut size={16} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </section>
    </div>
  );
}