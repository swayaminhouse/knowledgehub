import React, { useState, useEffect } from 'react';
import {
  StickyNote,
  Plus,
  Search,
  X,
  AlertCircle,
  FolderOpen,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { noteService } from '../services/noteService';
import { resourceService } from '../services/resourceService';
import { NoteCard } from '../components/notes/NoteCard';
import { NoteModal } from '../components/notes/NoteModal';
import { Modal } from '../components/common/Modal';

export function MyNotes() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [notes, setNotes] = useState([]);
  const [availableResources, setAvailableResources] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchNotes = async () => {
    setLoading(true);
    setError('');

    try {
      const [notesRes, resourcesRes] = await Promise.all([
        noteService.getNotes({ search: searchTerm }),
        resourceService.getResources({ limit: 100 }),
      ]);

      if (notesRes.success && notesRes.data) {
        setNotes(notesRes.data.notes || []);
      }

      if (resourcesRes.success && resourcesRes.data) {
        setAvailableResources(resourcesRes.data.resources || []);
      }
    } catch (err) {
      setError('Failed to fetch personal notes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [searchTerm]);

  const handleSaveNote = async (data) => {
    if (data.id) {
      await noteService.updateNote(data.id, {
        title: data.title,
        content: data.content,
      });
    } else {
      await noteService.createNote({
        resource_id: data.resource_id,
        title: data.title,
        content: data.content,
      });
    }

    await fetchNotes();
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;

    setDeleting(true);

    try {
      await noteService.deleteNote(deleteCandidate.id);
      setDeleteCandidate(null);
      await fetchNotes();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete note');
    } finally {
      setDeleting(false);
    }
  };

  const openNewNoteModal = () => {
    setEditingNote(null);
    setModalOpen(true);
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              color: '#003c52',
              fontWeight: 700,
              fontSize: 'clamp(1.5rem, 3vw, 1.85rem)',
              letterSpacing: '-0.025em',
            }}
          >
            My Personal Notes
          </h1>

          <p
            style={{
              margin: '0.45rem 0 0',
              fontSize: '0.9rem',
              lineHeight: 1.6,
              color: 'var(--text-muted, #5b6577)',
            }}
          >
            All your insights, summaries, and references linked directly to
            learning resources.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewNoteModal}
          className="btn btn-primary"
          disabled={availableResources.length === 0}
          title={
            availableResources.length === 0
              ? 'Add a resource to your library first'
              : 'Create a new note'
          }
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            flexShrink: 0,
          }}
        >
          <Plus size={18} aria-hidden="true" />
          <span>New Note</span>
        </button>
      </div>

      {/* Search Toolbar */}
      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ position: 'relative', width: '100%', maxWidth: '480px' }}>
          <Search
            size={18}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted, #5b6577)',
              pointerEvents: 'none',
            }}
          />

          <input
            type="search"
            aria-label="Search personal notes"
            placeholder="Search within your notes content or title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
            style={{
              paddingLeft: '2.5rem',
              paddingRight: searchTerm ? '2.5rem' : '1rem',
            }}
          />

          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear note search"
              title="Clear search"
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.25rem',
                background: 'transparent',
                border: 0,
                borderRadius: '6px',
                color: 'var(--text-muted, #5b6577)',
                cursor: 'pointer',
              }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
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
            Loading your personal notes...
          </p>
        </div>
      ) : notes.length === 0 ? (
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
          {searchTerm ? (
            <StickyNote
              size={48}
              aria-hidden="true"
              color="var(--text-muted, #5b6577)"
              style={{ margin: '0 auto 1rem', opacity: 0.65 }}
            />
          ) : (
            <FolderOpen
              size={48}
              aria-hidden="true"
              color="var(--text-muted, #5b6577)"
              style={{ margin: '0 auto 1rem', opacity: 0.65 }}
            />
          )}

          <h3
            style={{
              margin: '0 0 0.5rem',
              color: 'var(--text, #003c52',
              fontSize: '1.15rem',
              fontWeight: 700,
            }}
          >
            {searchTerm
              ? 'No Notes Match Your Search'
              : 'No Personal Notes Yet'}
          </h3>

          <p
            style={{
              maxWidth: 450,
              margin: '0 auto 1.5rem',
              color: 'var(--text-muted, #5b6577)',
              fontSize: '0.875rem',
              lineHeight: 1.6,
            }}
          >
            {searchTerm
              ? 'Try another search query or clear the filter.'
              : availableResources.length === 0
                ? 'Upload or save a learning resource first, then attach notes and key takeaways.'
                : 'Keep notes, equations, study guides, and reflections connected to your learning materials.'}
          </p>

          {availableResources.length > 0 && !searchTerm && (
            <button
              type="button"
              onClick={openNewNoteModal}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <Plus size={16} aria-hidden="true" />
              <span>Create Your First Note</span>
            </button>
          )}
        </div>
      ) : (
        /* Notes Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
            gap: '1.25rem',
          }}
        >
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              showResourceLink={true}
              onEdit={(selectedNote) => {
                setEditingNote(selectedNote);
                setModalOpen(true);
              }}
              onDelete={
                isAdmin
                  ? (selectedNote) => setDeleteCandidate(selectedNote)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Note Create/Edit Modal */}
      <NoteModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveNote}
        initialNote={editingNote}
        availableResources={availableResources}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteCandidate)}
        onClose={() => {
          if (!deleting) setDeleteCandidate(null);
        }}
        title="Delete Personal Note"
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
              {deleting ? 'Deleting...' : 'Delete Note'}
            </button>
          </>
        }
      >
        <p
          style={{
            margin: 0,
            color: 'var(--text, #003c52)',
            fontSize: '0.925rem',
            lineHeight: 1.6,
          }}
        >
          Are you sure you want to delete note{' '}
          <strong>
            "{deleteCandidate?.title || 'Untitled Note'}"
          </strong>
          ?
        </p>
      </Modal>
    </div>
  );
}