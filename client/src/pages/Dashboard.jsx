import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Link2,
  FolderOpen,
  StickyNote,
  UploadCloud,
  ArrowRight,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/dashboardService';
import api from '../services/api';
import { resourceService } from '../services/resourceService';
import { ResourceCard } from '../components/resources/ResourceCard';
import { Modal } from '../components/common/Modal';

export function Dashboard() {
  const { user } = useAuth();

  const [summary, setSummary] = useState({
    totalResources: 0,
    totalDocuments: 0,
    totalLinks: 0,
    totalNotes: 0,
  });

  const [recentData, setRecentData] = useState({
    recentlyAdded: [],
    recentlyAccessed: [],
  });

  const [notes, setNotes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const [sumRes, recRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getRecent(),
      ]);

      if (sumRes.success && sumRes.data) {
        setSummary(sumRes.data);
      }

      if (recRes.success && recRes.data) {
        setRecentData(recRes.data);
      }

      try {
        const notesRes = await api.get('/notes');
        const notesPayload = notesRes.data;
        const notesList =
          notesPayload?.data?.notes ??
          notesPayload?.data?.items ??
          notesPayload?.notes ??
          notesPayload?.data;

        setNotes(Array.isArray(notesList) ? notesList : []);
      } catch (notesErr) {
        console.error('Unable to load dashboard notes:', notesErr);
        setNotes([]);
      }
    } catch (err) {
      setError(
        'Unable to load dashboard metrics. Check server connectivity.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const confirmDelete = async () => {
    if (!deleteCandidate) return;

    setDeleting(true);

    try {
      await resourceService.deleteResource(deleteCandidate.id);
      setDeleteCandidate(null);
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resource');
    } finally {
      setDeleting(false);
    }
  };

  const statCards = [
    {
      title: 'Total Learning Resources',
      value: summary.totalResources,
      icon: FolderOpen,
      color: 'var(--color-primary)',
      bgColor: 'var(--color-primary-light)',
      link: '/library',
    },
    {
      title: 'Uploaded Documents',
      value: summary.totalDocuments,
      icon: FileText,
      color: 'var(--color-accent)',
      bgColor: 'var(--color-accent-light)',
      link: '/library?type=document',
    },
    {
      title: 'Saved Learning Links',
      value: summary.totalLinks,
      icon: Link2,
      color: 'var(--color-warning-text)',
      bgColor: 'var(--color-warning-light)',
      link: '/library?type=website',
    },
    {
      title: 'Personal Study Notes',
      value: summary.totalNotes,
      icon: StickyNote,
      color: 'var(--color-text-muted)',
      bgColor: 'var(--color-bg-subtle)',
      link: '/notes',
    },
  ];

  return (
    <div className="animate-fade-in">
      {/* Welcome Banner */}
      <section
        className="card dashboard-welcome"
        style={{
          marginBottom: '2rem',
          padding: '2rem 2.25rem',
          background: 'var(--gradient-primary)',
          color: '#ffffff',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-md)',
          border: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1.5rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '0.5rem',
              }}
            >
              <Sparkles size={18} color="#fead06" />

              <span
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#eaf5ef',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                KnowledgeHub Workspace
              </span>
            </div>

            <h1
              style={{
                color: '#ffffff',
                fontSize: '1.75rem',
                fontWeight: 700,
                margin: '0 0 0.5rem 0',
              }}
            >
              Welcome back, {user?.name || 'Scholar'}!
            </h1>

            <p
              style={{
                color: '#eaf3f5',
                fontSize: '0.95rem',
                maxWidth: '600px',
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Your centralized digital repository for educational files,
              research docs, video lectures, and personal study notes.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <Link
              to="/add-resource?tab=upload"
              className="btn"
              style={{
                backgroundColor: '#ffffff',
                color: 'var(--color-primary)',
                fontWeight: 600,
                border: '1px solid rgba(255,255,255,0.5)',
              }}
            >
              <UploadCloud size={18} />
              <span>Upload Document</span>
            </Link>

            <Link
              to="/add-resource?tab=link"
              className="btn"
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                color: '#ffffff',
                fontWeight: 600,
                border: '1px solid rgba(255,255,255,0.35)',
              }}
            >
              <Link2 size={18} />
              <span>Add Learning Link</span>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <Link
              key={stat.title}
              to={stat.link}
              className="card card-hover"
              style={{ textDecoration: 'none' }}
            >
              <div
                className="card-body"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1.25rem',
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: stat.bgColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: stat.color,
                    flexShrink: 0,
                  }}
                >
                  <Icon size={26} />
                </div>

                <div>
                  <div
                    style={{
                      fontSize: '1.75rem',
                      fontWeight: 700,
                      color: 'var(--color-text-main)',
                      lineHeight: 1.1,
                    }}
                  >
                    {loading ? '—' : stat.value}
                  </div>

                  <div
                    style={{
                      fontSize: '0.85rem',
                      color: 'var(--color-text-muted)',
                      marginTop: '0.2rem',
                      fontWeight: 500,
                    }}
                  >
                    {stat.title}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recently Added Resources */}
      <section style={{ marginTop: '2.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              Recently Added Materials
            </h2>

            <p
              style={{
                fontSize: '0.85rem',
                color: 'var(--color-text-muted)',
              }}
            >
              The latest documents and links added to your library
            </p>
          </div>

          <Link
            to="/library"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: 'var(--color-primary)',
            }}
          >
            <span>View All Library</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {recentData.recentlyAdded.length === 0 && !loading ? (
          <div
            className="card"
            style={{
              padding: '3rem 2rem',
              textAlign: 'center',
              backgroundColor: 'var(--color-bg-card)',
              border: '2px dashed var(--color-border)',
            }}
          >
            <FolderOpen
              size={48}
              color="var(--color-text-light)"
              style={{ margin: '0 auto 1rem' }}
            />

            <h3
              style={{
                fontSize: '1.1rem',
                marginBottom: '0.5rem',
              }}
            >
              No Resources in Library Yet
            </h3>

            <p
              style={{
                fontSize: '0.875rem',
                color: 'var(--color-text-muted)',
                maxWidth: 450,
                margin: '0 auto 1.5rem',
                lineHeight: 1.6,
              }}
            >
              Start building your centralized digital library by uploading a
              PDF, document, or saving your favorite YouTube lecture.
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <Link
                to="/add-resource?tab=upload"
                className="btn btn-primary"
              >
                <UploadCloud size={16} />
                <span>Upload First File</span>
              </Link>

              <Link
                to="/add-resource?tab=link"
                className="btn btn-secondary"
              >
                <Link2 size={16} />
                <span>Save Link</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="resource-grid">
            {recentData.recentlyAdded.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                currentUserId={user?.id}
                currentUserRole={user?.role}
                onDelete={(res) => setDeleteCandidate(res)}
              />
            ))}
          </div>
        )}
      </section>

      {/* My Notes */}
      <section style={{ marginTop: '3rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <StickyNote size={19} color="var(--color-accent)" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                My Notes
              </h2>
            </div>
            <p
              style={{
                fontSize: '0.85rem',
                color: 'var(--color-text-muted)',
                marginTop: '0.35rem',
              }}
            >
              Your personal study notes in one place
            </p>
          </div>

          <Link
            to="/notes"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: 'var(--color-primary)',
            }}
          >
            <span>View All Notes</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {notes.length === 0 && !loading ? (
          <div
            className="card"
            style={{
              padding: '2.5rem 2rem',
              textAlign: 'center',
              backgroundColor: 'var(--color-bg-card)',
              border: '2px dashed var(--color-border)',
            }}
          >
            <StickyNote
              size={42}
              color="var(--color-text-light)"
              style={{ margin: '0 auto 1rem' }}
            />
            <h3
              style={{
                fontSize: '1.05rem',
                marginBottom: '0.5rem',
              }}
            >
              No Notes Yet
            </h3>
            <p
              style={{
                fontSize: '0.875rem',
                color: 'var(--color-text-muted)',
                maxWidth: 450,
                margin: '0 auto 1.25rem',
                lineHeight: 1.6,
              }}
            >
              Notes you create for your learning resources will appear here.
            </p>
            <Link to="/notes" className="btn btn-primary">
              <StickyNote size={16} />
              <span>Go to My Notes</span>
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {notes.slice(0, 4).map((note) => {
              const noteDate = note.updatedAt || note.updated_at || note.createdAt || note.created_at;
              const noteTitle = note.title?.trim() || 'Untitled Note';
              const noteContent = note.content || '';
              const resourceTitle =
                note.resourceTitle || note.resource_title || '';

              return (
                <article
                  key={note.id}
                  className="card"
                  style={{
                    padding: '1.25rem',
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--color-bg-subtle)',
                        color: 'var(--color-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <StickyNote size={18} />
                    </div>
                    <h3
                      style={{
                        fontSize: '1rem',
                        fontWeight: 650,
                        margin: 0,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {noteTitle}
                    </h3>
                  </div>

                  {resourceTitle && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.8rem',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      Resource: {resourceTitle}
                    </p>
                  )}

                  <p
                    style={{
                      margin: 0,
                      color: 'var(--color-text-muted)',
                      fontSize: '0.875rem',
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                      display: '-webkit-box',
                      WebkitLineClamp: 4,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {noteContent || 'No note content.'}
                  </p>

                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid var(--color-border)',
                      fontSize: '0.78rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    {noteDate
                      ? `Updated ${new Date(noteDate).toLocaleDateString()}`
                      : 'Personal note'}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Delete Learning Resource"
        footer={
          <>
            <button
              onClick={() => setDeleteCandidate(null)}
              className="btn btn-secondary"
              disabled={deleting}
            >
              Cancel
            </button>

            <button
              onClick={confirmDelete}
              className="btn btn-danger"
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Yes, Delete Resource'}
            </button>
          </>
        }
      >
        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--color-text-main)',
            lineHeight: 1.5,
          }}
        >
          Are you sure you want to delete{' '}
          <strong>"{deleteCandidate?.title}"</strong>?
        </p>

        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--color-text-muted)',
            marginTop: '0.5rem',
            lineHeight: 1.5,
          }}
        >
          This will permanently remove the resource along with any stored files
          and associated personal notes. This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}