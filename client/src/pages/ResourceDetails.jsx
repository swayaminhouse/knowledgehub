import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Edit2,
  Trash2,
  Plus,
  StickyNote,
  AlertCircle,
  FileText,
} from 'lucide-react';

import { resourceService } from '../services/resourceService';
import { noteService } from '../services/noteService';
import { ResourcePreview } from '../components/resources/ResourcePreview';
import { ResourceBadge } from '../components/common/FileIcon';
import { NoteCard } from '../components/notes/NoteCard';
import { NoteModal } from '../components/notes/NoteModal';
import { Modal } from '../components/common/Modal';

export function ResourceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Resource delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Notes state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [deleteNoteCandidate, setDeleteNoteCandidate] = useState(null);
  const [deletingNote, setDeletingNote] = useState(false);

  const fetchResource = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await resourceService.getResource(id);

      if (res.success && res.data) {
        setResource(res.data.resource);
      } else {
        setResource(null);
        setError('Could not load resource details.');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not load resource details.'
      );
      setResource(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResource();
  }, [id]);

  const handleDeleteResource = async () => {
    setDeleting(true);

    try {
      await resourceService.deleteResource(id);
      navigate('/library');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resource');
      setDeleting(false);
    }
  };

  const handleSaveNote = async (noteData) => {
    if (noteData.id) {
      await noteService.updateNote(noteData.id, {
        title: noteData.title,
        content: noteData.content,
      });
    } else {
      await noteService.createNote({
        resource_id: id,
        title: noteData.title,
        content: noteData.content,
      });
    }

    setNoteModalOpen(false);
    setEditingNote(null);
    await fetchResource();
  };

  const handleDeleteNote = async () => {
    if (!deleteNoteCandidate) return;

    setDeletingNote(true);

    try {
      await noteService.deleteNote(deleteNoteCandidate.id);
      setDeleteNoteCandidate(null);
      await fetchResource();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete note');
    } finally {
      setDeletingNote(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';

    const date = new Date(dateStr);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          minHeight: '260px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          color: 'var(--text-muted, #5b6577)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 40,
            height: 40,
            border: '3px solid var(--border, #dbe5ef)',
            borderTopColor: 'var(--primary, #003c52)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <p style={{ margin: 0 }}>Loading resource details...</p>
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div
        className="card"
        style={{
          padding: 'clamp(2rem, 5vw, 3rem) 1.5rem',
          textAlign: 'center',
          maxWidth: 600,
          margin: '2rem auto',
        }}
      >
        <AlertCircle
          size={44}
          aria-hidden="true"
          color="var(--danger, #dc2626)"
          style={{ margin: '0 auto 1rem' }}
        />

        <h3
          style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: 'var(--text, #1d1d1d)',
            margin: '0 0 0.5rem',
          }}
        >
          Resource Not Found
        </h3>

        <p
          style={{
            color: 'var(--text-muted, #5b6577)',
            margin: '0 0 1.5rem',
            lineHeight: 1.6,
          }}
        >
          {error ||
            'The requested resource may have been deleted or is inaccessible.'}
        </p>

        <Link
          to="/library"
          className="btn btn-primary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Library</span>
        </Link>
      </div>
    );
  }

  const isFile = Boolean(resource.file?.id);
  const isLink = Boolean(resource.link?.url);
  const notes = resource.notes || [];

  const fileSize = Number(resource.file?.fileSize || 0);
  const resourceType = resource.resourceType || 'Resource';

  const metadataLabelStyle = {
    display: 'block',
    color: 'var(--text-muted, #5b6577)',
    fontSize: '0.75rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '0.35rem',
  };

  const metadataValueStyle = {
    color: 'var(--text, #1d1d1d)',
    fontSize: '0.875rem',
    fontWeight: 500,
    lineHeight: 1.5,
    overflowWrap: 'anywhere',
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.75rem',
        minWidth: 0,
      }}
    >
      {/* Top Navigation & Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <Link
          to="/library"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            color: 'var(--text-muted, #5b6577)',
            fontSize: '0.9rem',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={17} />
          <span>Back to Library</span>
        </Link>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            flexWrap: 'wrap',
          }}
        >
          {isFile && (
            <a
              href={resourceService.getFileDownloadUrl(resource.id, true)}
              download
              className="btn btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                textDecoration: 'none',
              }}
            >
              <Download size={16} />
              <span>Download File</span>
            </a>
          )}

          {isLink && (
            <a
              href={resource.link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                textDecoration: 'none',
              }}
            >
              <ExternalLink size={16} />
              <span>Open Link</span>
            </a>
          )}

          <Link
            to={`/resources/${resource.id}/edit`}
            className="btn btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              textDecoration: 'none',
            }}
          >
            <Edit2 size={16} />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="btn btn-outline-danger"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <Trash2 size={16} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Main Content: Preview and Metadata */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(260px, 340px)',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* Main Column */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            minWidth: 0,
          }}
        >
          {/* Resource Header */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                marginBottom: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <ResourceBadge resource={resource} />

              {resource.subject && (
                <span className="subject-chip">{resource.subject}</span>
              )}
            </div>

            <h1
              style={{
                margin: 0,
                color: 'var(--text, #1d1d1d)',
                fontSize: 'clamp(1.5rem, 3vw, 1.85rem)',
                fontWeight: 700,
                lineHeight: 1.3,
                letterSpacing: '-0.02em',
                overflowWrap: 'anywhere',
              }}
            >
              {resource.title}
            </h1>
          </div>

          {/* Embedded Content / Preview */}
          <ResourcePreview resource={resource} />

          {/* Description */}
          {resource.description && (
            <section
              className="card"
              style={{ padding: 'clamp(1.25rem, 3vw, 1.5rem)' }}
            >
              <h3
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: 'var(--text, #1d1d1d)',
                  margin: '0 0 0.75rem',
                }}
              >
                Overview &amp; Context
              </h3>

              <p
                style={{
                  color: 'var(--text-muted, #5b6577)',
                  lineHeight: 1.7,
                  fontSize: '0.925rem',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  margin: 0,
                }}
              >
                {resource.description}
              </p>
            </section>
          )}

          {/* Personal Notes */}
          <section
            className="card"
            style={{ padding: 'clamp(1.25rem, 3vw, 1.75rem)' }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.85rem',
                marginBottom: '1.25rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  minWidth: 0,
                }}
              >
                <StickyNote
                  size={20}
                  color="var(--accent, #03704e)"
                  aria-hidden="true"
                />

                <h3
                  style={{
                    fontSize: '1.1rem',
                    fontWeight: 700,
                    color: 'var(--text, #1d1d1d)',
                    margin: 0,
                  }}
                >
                  Personal Study Notes
                </h3>

                <span
                  style={{
                    backgroundColor: 'var(--bg-alt, #f7f9fc)',
                    color: 'var(--text-muted, #5b6577)',
                    border: '1px solid var(--border, #dbe5ef)',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                  }}
                >
                  {notes.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingNote(null);
                  setNoteModalOpen(true);
                }}
                className="btn btn-primary btn-sm"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Plus size={15} />
                <span>Add Note</span>
              </button>
            </div>

            {notes.length === 0 ? (
              <div
                style={{
                  padding: '2rem 1.25rem',
                  textAlign: 'center',
                  backgroundColor: 'var(--bg-alt, #f7f9fc)',
                  borderRadius: 'var(--radius-md, 10px)',
                  border: '1px dashed var(--border, #dbe5ef)',
                }}
              >
                <StickyNote
                  size={30}
                  color="var(--text-muted, #5b6577)"
                  style={{ margin: '0 auto 0.75rem', opacity: 0.7 }}
                />

                <p
                  style={{
                    fontSize: '0.875rem',
                    color: 'var(--text-muted, #5b6577)',
                    lineHeight: 1.6,
                    margin: '0 0 1rem',
                  }}
                >
                  No personal notes attached to this resource yet. Jot down
                  formulas, reminders, or chapter summaries.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setEditingNote(null);
                    setNoteModalOpen(true);
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Plus size={14} />
                  <span>Create First Note</span>
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                  gap: '1rem',
                }}
              >
                {notes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    showResourceLink={false}
                    onEdit={(selectedNote) => {
                      setEditingNote(selectedNote);
                      setNoteModalOpen(true);
                    }}
                    onDelete={(selectedNote) =>
                      setDeleteNoteCandidate(selectedNote)
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Metadata Sidebar */}
        <aside
          className="card"
          style={{
            padding: 'clamp(1.25rem, 3vw, 1.5rem)',
            minWidth: 0,
          }}
        >
          <h4
            style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: 'var(--text, #1d1d1d)',
              margin: '0 0 1.25rem',
            }}
          >
            Resource Information
          </h4>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.15rem',
            }}
          >
            <div>
              <span style={metadataLabelStyle}>Resource Type</span>
              <span
                style={{
                  ...metadataValueStyle,
                  textTransform: 'capitalize',
                }}
              >
                {resourceType}
              </span>
            </div>

            {resource.subject && (
              <div>
                <span style={metadataLabelStyle}>Subject / Topic</span>
                <span style={metadataValueStyle}>{resource.subject}</span>
              </div>
            )}

            {isFile && (
              <>
                <div>
                  <span style={metadataLabelStyle}>Original File Name</span>
                  <span style={metadataValueStyle}>
                    {resource.file?.originalName || '—'}
                  </span>
                </div>

                <div>
                  <span style={metadataLabelStyle}>File Size</span>
                  <span style={metadataValueStyle}>
                    {(fileSize / (1024 * 1024)).toFixed(2)} MB
                  </span>
                </div>

                <div>
                  <span style={metadataLabelStyle}>MIME Format</span>
                  <span style={metadataValueStyle}>
                    {resource.file?.mimeType || '—'}
                  </span>
                </div>
              </>
            )}

            {isLink && (
              <>
                <div>
                  <span style={metadataLabelStyle}>Provider</span>
                  <span style={metadataValueStyle}>
                    {resource.link?.provider || 'Web'}
                  </span>
                </div>

                <div>
                  <span style={metadataLabelStyle}>Destination URL</span>
                  <a
                    href={resource.link?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'flex-start',
                      gap: '0.35rem',
                      color: 'var(--primary, #003c52)',
                      fontSize: '0.875rem',
                      lineHeight: 1.5,
                      overflowWrap: 'anywhere',
                      textDecoration: 'none',
                    }}
                  >
                    <span>{resource.link?.url}</span>
                    <ExternalLink
                      size={13}
                      style={{ flexShrink: 0, marginTop: 3 }}
                    />
                  </a>
                </div>
              </>
            )}

            <div
              aria-hidden="true"
              style={{
                height: 1,
                backgroundColor: 'var(--border, #dbe5ef)',
                margin: '0.15rem 0',
              }}
            />

            <div>
              <span style={metadataLabelStyle}>Date Added</span>
              <span style={metadataValueStyle}>
                {formatDate(resource.createdAt)}
              </span>
            </div>

            <div>
              <span style={metadataLabelStyle}>Last Updated</span>
              <span style={metadataValueStyle}>
                {formatDate(resource.updatedAt)}
              </span>
            </div>

            <div>
              <span style={metadataLabelStyle}>Last Accessed</span>
              <span style={metadataValueStyle}>
                {formatDate(resource.lastAccessedAt)}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Delete Resource Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          if (!deleting) setShowDeleteModal(false);
        }}
        title="Delete Resource"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowDeleteModal(false)}
              className="btn btn-secondary"
              disabled={deleting}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleDeleteResource}
              className="btn btn-danger"
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete Resource'}
            </button>
          </>
        }
      >
        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text, #1d1d1d)',
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          Are you sure you want to permanently delete{' '}
          <strong>"{resource.title}"</strong>?
        </p>

        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted, #5b6577)',
            lineHeight: 1.6,
            margin: '0.65rem 0 0',
          }}
        >
          This will permanently delete the resource, associated file, and all
          personal notes attached to it.
        </p>
      </Modal>

      {/* Note Add/Edit Modal */}
      <NoteModal
        isOpen={noteModalOpen}
        onClose={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        initialNote={editingNote}
        resourceId={id}
      />

      {/* Delete Note Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteNoteCandidate)}
        onClose={() => {
          if (!deletingNote) setDeleteNoteCandidate(null);
        }}
        title="Delete Note"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteNoteCandidate(null)}
              className="btn btn-secondary"
              disabled={deletingNote}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleDeleteNote}
              className="btn btn-danger"
              disabled={deletingNote}
            >
              {deletingNote ? 'Deleting...' : 'Delete Note'}
            </button>
          </>
        }
      >
        <p
          style={{
            fontSize: '0.925rem',
            color: 'var(--text, #1d1d1d)',
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          Delete this note:{' '}
          <strong>
            "{deleteNoteCandidate?.title || 'Untitled Note'}"
          </strong>
          ?
        </p>
      </Modal>
    </div>
  );
}