import React from 'react';
import { Link } from 'react-router-dom';
import { FileQuestion, ArrowLeft } from 'lucide-react';

export function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '5rem 1rem' }}>
      <FileQuestion size={56} color="#94a3b8" style={{ margin: '0 auto 1.5rem' }} />
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>404 — Page Not Found</h1>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: 440, margin: '0 auto 2rem' }}>
        The learning page or resource you are looking for doesn't exist or has moved.
      </p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={16} />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
