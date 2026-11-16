import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          width: '100%',
          backgroundColor: 'var(--bg, #ffffff)',
          color: 'var(--text, #1d1d1d)',
          fontFamily: 'var(--font-body, Inter, sans-serif)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            role="status"
            aria-label="Loading"
            style={{
              width: 40,
              height: 40,
              border: '3px solid var(--border, #dbe5ef)',
              borderTopColor: 'var(--primary, #003c52)',
              borderRightColor: 'var(--accent, #03704e)',
              borderRadius: '50%',
              animation: 'knowledgehub-spin 1s linear infinite',
              margin: '0 auto 1rem',
            }}
          />

          <p
            style={{
              color: 'var(--text-muted, #5b6577)',
              fontSize: '0.9rem',
              fontWeight: 500,
              margin: 0,
            }}
          >
            Loading KnowledgeHub...
          </p>
        </div>

        <style>
          {`
            @keyframes knowledgehub-spin {
              from {
                transform: rotate(0deg);
              }
              to {
                transform: rotate(360deg);
              }
            }
          `}
        </style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  return children;
}