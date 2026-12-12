import React from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Trash2, Calendar, ExternalLink } from 'lucide-react';

export function NoteCard({
  note,
  onEdit,
  onDelete,
  showResourceLink = true,
}) {
  const formatDate = (dateStr) => {
    if (!dateStr) return '';

    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div
      className="card card-hover animate-fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--surface, #ffffff)',
        borderColor: 'var(--border, #dbe5ef)',
      }}
    >
      <div
        className="card-body"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        {/* Header with title and actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}
        >
          <h4
            style={{
              fontSize: '1rem',
              fontWeight: 600,
              color: 'var(--text, #003c52)',
              margin: 0,
              overflowWrap: 'anywhere',
            }}
          >
            {note.title || 'Untitled Note'}
          </h4>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => onEdit(note)}
              className="btn btn-ghost btn-sm"
              style={{
                padding: '4px',
                color: 'var(--text-muted, #5b6577)',
              }}
              title="Edit Note"
              aria-label="Edit note"
            >
              <Edit2 size={15} />
            </button>

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(note)}
                className="btn btn-ghost btn-sm"
                style={{
                  padding: '4px',
                  color: 'var(--danger, #dc2626)',
                }}
                title="Delete Note"
                aria-label="Delete note"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Note content */}
        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text, #003c52)',
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            flex: 1,
            margin: 0,
          }}
        >
          {note.content}
        </p>

        {/* Associated resource and date */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: '0.75rem',
            borderTop: '1px solid var(--border, #dbe5ef)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.775rem',
            color: 'var(--text-muted, #5b6577)',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <Calendar size={13} />
            <span>
              Updated {formatDate(note.updatedAt || note.createdAt)}
            </span>
          </div>

          {showResourceLink && note.resource && (
            <Link
              to={`/resources/${note.resource.id || note.resourceId}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                color: 'var(--primary, #003c52)',
                fontWeight: 500,
                textDecoration: 'none',
                minWidth: 0,
                overflowWrap: 'anywhere',
              }}
              title="Open associated learning resource"
            >
              <span>{note.resource.title}</span>
              <ExternalLink size={12} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}