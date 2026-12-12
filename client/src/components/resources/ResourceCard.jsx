
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MoreVertical,
  ExternalLink,
  Edit2,
  Trash2,
  Calendar,
  FileText,
  ArrowRight,
} from 'lucide-react';

import { FileIcon, ResourceBadge } from '../common/FileIcon';


export function ResourceCard({
  resource,
  onDelete,
  currentUserId,
  currentUserRole,
}) {
  const [showMenu, setShowMenu] = useState(false);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';

    const date = new Date(dateStr);

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isExternalLink = !!resource.link?.url;
  const isFile = !!resource.file?.id;

  // Compare IDs as strings because PostgreSQL IDs may be numbers
  // while the authenticated user's ID may be a string.
  const isOwner =
    currentUserId !== undefined &&
    currentUserId !== null &&
    resource.userId !== undefined &&
    resource.userId !== null &&
    String(currentUserId) === String(resource.userId);

  const isAdmin = currentUserRole === 'admin';

  const menuItemStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: '100%',
    padding: '9px 12px',
    fontSize: '0.85rem',
    color: 'var(--text)',
    textDecoration: 'none',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    textAlign: 'left',
  };

  return (
    <div
      className="card card-hover animate-fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      <div
        className="card-body"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.875rem',
        }}
      >
        {/* Header with resource type and actions menu */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                flexShrink: 0,
                borderRadius: '10px',
                background:
                  'linear-gradient(135deg, rgba(0, 60, 82, 0.08) 0%, rgba(3, 112, 78, 0.08) 100%)',
                border: '1px solid rgba(0, 60, 82, 0.12)',
                color: '#003c52',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileIcon resource={resource} size={20} />
            </div>

            <ResourceBadge resource={resource} />
          </div>

          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              aria-label="More actions"
              aria-expanded={showMenu}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: '1px solid transparent',
                cursor: 'pointer',
                color: 'var(--text-muted, #5b6577)',
                padding: '6px',
                borderRadius: 'var(--radius-sm, 6px)',
              }}
            >
              <MoreVertical size={18} />
            </button>

            {showMenu && (
              <>
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 10,
                  }}
                  onClick={() => setShowMenu(false)}
                />

                <div
                  role="menu"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '100%',
                    backgroundColor: 'var(--surface, #ffffff)',
                    border: '1px solid var(--border, #dbe5ef)',
                    borderRadius: 'var(--radius-md, 8px)',
                    boxShadow:
                      'var(--shadow-lg, 0 8px 24px rgba(0, 0, 0, 0.12))',
                    width: 170,
                    zIndex: 20,
                    padding: '4px 0',
                    overflow: 'hidden',
                  }}
                >
                  {/* All authenticated users can view resource details */}
                  <Link
                    to={`/resources/${resource.id}`}
                    role="menuitem"
                    style={menuItemStyle}
                    onClick={() => setShowMenu(false)}
                  >
                    <ExternalLink size={15} />
                    <span>View Details</span>
                  </Link>

                  {/* Only the resource owner can edit */}
                  {(isOwner || isAdmin) && (
                    <Link
                      to={`/resources/${resource.id}/edit`}
                      role="menuitem"
                      style={menuItemStyle}
                      onClick={() => setShowMenu(false)}
                    >
                      <Edit2 size={15} />
                      <span>Edit Resource</span>
                    </Link>
                  )}

                  {/* All authenticated users can open external links */}
                  {isExternalLink && (
                    <a
                      href={resource.link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      role="menuitem"
                      style={menuItemStyle}
                      onClick={() => setShowMenu(false)}
                    >
                      <ExternalLink size={15} />
                      <span>Open Link</span>
                    </a>
                  )}

                  {/* Show separator and Delete only to the Admin */}
                  {isAdmin && (
                    <>
                      <div
                        style={{
                          height: 1,
                          backgroundColor: 'var(--border, #dbe5ef)',
                          margin: '4px 0',
                        }}
                      />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowMenu(false);
                          onDelete?.(resource);
                        }}
                        style={{
                          ...menuItemStyle,
                          color: 'var(--danger, #dc2626)',
                        }}
                      >
                        <Trash2 size={15} />
                        <span>Delete</span>
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Resource title */}
        <div>
          <Link
            to={`/resources/${resource.id}`}
            className="resource-card-title"
            title={resource.title}
          >
            {resource.title}
          </Link>
        </div>

        {/* Resource description or subtle file/link summary */}
        {resource.description ? (
          <p
            style={{
              fontSize: '0.85rem',
              color: 'var(--text-muted, #5b6577)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              lineHeight: 1.55,
              margin: 0,
            }}
          >
            {resource.description}
          </p>
        ) : (
          <p
            style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted, #5b6577)',
              opacity: 0.8,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              margin: 0,
            }}
          >
            {resource.file?.originalName
              ? `${resource.file.originalName}${
                  resource.file.fileSize
                    ? ` • ${(resource.file.fileSize / (1024 * 1024)).toFixed(2)} MB`
                    : ''
                }`
              : resource.link?.provider || 'Knowledge resource'}
          </p>
        )}

        {/* Subject or topic chip */}
        {resource.subject && (
          <div style={{ marginTop: 'auto', paddingTop: '0.25rem' }}>
            <span className="subject-chip">{resource.subject}</span>
          </div>
        )}

        {/* Card footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border, #dbe5ef)',
            fontSize: '0.8rem',
            color: 'var(--text-muted, #5b6577)',
            marginTop: resource.subject ? 0 : 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <Calendar size={14} />
            <span>{formatDate(resource.createdAt)}</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            {resource.notesCount > 0 && (
              <span
                title={`${resource.notesCount} personal notes`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  color: 'var(--primary-emerald, #03704e)',
                }}
              >
                <FileText size={14} />
                <span style={{ fontWeight: 600 }}>
                  {resource.notesCount}
                </span>
              </span>
            )}

            <Link
              to={`/resources/${resource.id}`}
              className="btn btn-primary btn-sm resource-open-btn"
              style={{
                padding: '0.4rem 0.9rem',
                whiteSpace: 'nowrap',
                borderRadius: '10px',
              }}
            >
              <span>Open</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}