import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';

export function NoteModal({
  isOpen,
  onClose,
  onSave,
  initialNote = null,
  resourceId = null,
  availableResources = [],
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedResourceId, setSelectedResourceId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialNote) {
      setTitle(initialNote.title || '');
      setContent(initialNote.content || '');
      setSelectedResourceId(
        initialNote.resourceId || resourceId || ''
      );
    } else {
      setTitle('');
      setContent('');
      setSelectedResourceId(
        resourceId || availableResources[0]?.id || ''
      );
    }

    setError('');
  }, [initialNote, resourceId, availableResources, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
      setError('Note content cannot be empty.');
      return;
    }

    const targetResourceId = resourceId || selectedResourceId;

    if (!targetResourceId) {
      setError('Please select an associated resource for this note.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onSave({
        id: initialNote?.id,
        resource_id: targetResourceId,
        title: title.trim(),
        content: content.trim(),
      });

      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to save note.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialNote ? 'Edit Personal Note' : 'Add Personal Note'}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="submit"
            form="note-form"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading
              ? 'Saving...'
              : initialNote
                ? 'Update Note'
                : 'Save Note'}
          </button>
        </>
      }
    >
      <form id="note-form" onSubmit={handleSubmit}>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {!resourceId &&
          !initialNote &&
          availableResources.length > 0 && (
            <div className="form-group">
              <label className="form-label" htmlFor="note-resource">
                Associated Resource <span aria-hidden="true">*</span>
              </label>

              <select
                id="note-resource"
                value={selectedResourceId}
                onChange={(e) => setSelectedResourceId(e.target.value)}
                className="form-select"
                required
              >
                <option value="" disabled>
                  Select a resource from your library...
                </option>

                {availableResources.map((res) => (
                  <option key={res.id} value={res.id}>
                    {res.title} ({res.resourceType})
                  </option>
                ))}
              </select>
            </div>
          )}

        <div className="form-group">
          <label className="form-label" htmlFor="note-title">
            Note Title <span className="text-muted">(Optional)</span>
          </label>

          <input
            id="note-title"
            type="text"
            placeholder="e.g., Key insights, Study summary, Next steps"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="form-input"
            maxLength={255}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="note-content">
            Note Content <span aria-hidden="true">*</span>
          </label>

          <textarea
            id="note-content"
            placeholder="Write your personal thoughts, formulas, takeaways, or references..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="form-textarea"
            style={{ minHeight: '160px', resize: 'vertical' }}
            required
          />
        </div>
      </form>
    </Modal>
  );
}