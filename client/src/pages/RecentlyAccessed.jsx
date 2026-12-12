import React, { useState, useEffect } from 'react';
import { Clock, ArrowRight, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { resourceService } from '../services/resourceService';
import { ResourceCard } from '../components/resources/ResourceCard';
import { Modal } from '../components/common/Modal';

export function RecentlyAccessed() {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAccessed = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await resourceService.getResources({
        sort: 'accessed',
        limit: 24,
      });

      if (res.success && res.data) {
        // Keep only resources that have actually been accessed.
        const accessedOnly = res.data.resources.filter(
          (resource) => Boolean(resource.lastAccessedAt)
        );

        setResources(accessedOnly);
      } else {
        setResources([]);
      }
    } catch (err) {
      setError('Failed to load recently accessed materials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccessed();
  }, []);

  const confirmDelete = async () => {
    if (!deleteCandidate) return;

    setDeleting(true);

    try {
      await resourceService.deleteResource(deleteCandidate.id);
      setDeleteCandidate(null);
      await fetchAccessed();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resource');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            marginBottom: '0.4rem',
          }}
        >
          <Clock
            size={23}
            color="var(--accent, #03704e)"
            aria-hidden="true"
          />

          <h1
            style={{
              margin: 0,
              color: 'var(--text, #003c52)',
              fontSize: 'clamp(1.5rem, 3vw, 1.85rem)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
            }}
          >
            Recently Accessed
          </h1>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '0.9rem',
            color: 'var(--text-muted, #5b6577)',
            lineHeight: 1.6,
          }}
        >
          Learning materials ordered chronologically by your most recent review
          sessions.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div
          className="alert alert-error"
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.65rem',
            marginBottom: '1rem',
          }}
        >
          <AlertCircle
            size={18}
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: '2px' }}
          />
          <span>{error}</span>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            textAlign: 'center',
            padding: '4rem 1rem',
            color: 'var(--text-muted, #5b6577)',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 36,
              height: 36,
              border: '3px solid var(--border, #dbe5ef)',
              borderTopColor: 'var(--primary, #003c52)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem',
            }}
          />

          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            Loading recently accessed materials...
          </p>
        </div>
      ) : resources.length === 0 ? (
        /* Empty State */
        <div
          className="card"
          style={{
            padding: 'clamp(2rem, 6vw, 3.5rem) 1.5rem',
            textAlign: 'center',
            backgroundColor: 'var(--surface, #ffffff)',
            border: '2px dashed var(--border, #dbe5ef)',
          }}
        >
          <Clock
            size={48}
            aria-hidden="true"
            color="var(--text-muted, #5b6577)"
            style={{ margin: '0 auto 1rem', opacity: 0.65 }}
          />

          <h3
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              color: 'var(--text, #003c52)',
              margin: '0 0 0.5rem',
            }}
          >
            No Access History Yet
          </h3>

          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--text-muted, #5b6577)',
              lineHeight: 1.6,
              maxWidth: 450,
              margin: '0 auto 1.5rem',
            }}
          >
            Whenever you open or review a document, video, or link in your
            library, it will automatically show up here.
          </p>

          <Link
            to="/library"
            className="btn btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              textDecoration: 'none',
            }}
          >
            <span>Browse Library</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        /* Recently Accessed Resources */
        <div className="resource-grid">
          {resources.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              currentUserId={user?.id}
              currentUserRole={user?.role}
              onDelete={(item) => setDeleteCandidate(item)}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteCandidate)}
        onClose={() => {
          if (!deleting) setDeleteCandidate(null);
        }}
        title="Delete Resource"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteCandidate(null)}
              className="btn btn-secondary"
              disabled={deleting}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={confirmDelete}
              className="btn btn-danger"
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </>
        }
      >
        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text, #003c52)',
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          Are you sure you want to delete{' '}
          <strong>"{deleteCandidate?.title}"</strong>?
        </p>

        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted, #5b6577)',
            lineHeight: 1.6,
            margin: '0.65rem 0 0',
          }}
        >
          This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}