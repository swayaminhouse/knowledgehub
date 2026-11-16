import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Download,
  ExternalLink,
  Edit2,
  Trash2,
  FileText,
} from 'lucide-react';

import { FileIcon, ResourceBadge } from '../common/FileIcon';
import { resourceService } from '../../services/resourceService';

export function ResourceListItem({ resource, onDelete }) {
  const formatDate = (dateStr) => {
    if (!dateStr) return '';

    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isFile = !!resource.file?.id;
  const isExternalLink = !!resource.link?.url;

  return (
    <div
      className="card card-hover animate-fade-in"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        padding: '1rem 1.25rem',
        gap: '1rem',
        marginBottom: '0.75rem',
        backgroundColor: 'var(--surface, #ffffff)',
        borderColor: 'var(--border, #dbe5ef)',
      }}
    >
      {/* Resource icon */}
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 'var(--radius-md, 8px)',
          backgroundColor: 'var(--primary-light, #eaf3f5)',
          color: 'var(--primary, #003c52)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <FileIcon resource={resource} size={22} />
      </div>

      {/* Main resource information */}
      <div style={{ flex: '1 1 220px', minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            flexWrap: 'wrap',
            marginBottom: '0.35rem',
          }}
        >
          <Link
            to={`/resources/${resource.id}`}
            style={{
              fontWeight: 600,
              fontSize: '1rem',
              color: 'var(--text, #003c52)',
              textDecoration: 'none',
              overflowWrap: 'anywhere',
            }}
          >
            {resource.title}
          </Link>

          <ResourceBadge resource={resource} />

          {resource.subject && (
            <span className="subject-chip">{resource.subject}</span>
          )}
        </div>

        {resource.description && (
          <p
            style={{
              fontSize: '0.85rem',
              color: 'var(--text-muted, #5b6577)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '650px',
              margin: 0,
              lineHeight: 1.5,
            }}
            title={resource.description}
          >
            {resource.description}
          </p>
        )}
      </div>

      {/* Resource metadata */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          fontSize: '0.825rem',
          color: 'var(--text-muted, #5b6577)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <Calendar size={14} />
          <span>{formatDate(resource.createdAt)}</span>
        </div>

        {resource.notesCount > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              color: 'var(--accent, #03704e)',
            }}
          >
            <FileText size={14} />
            <span style={{ fontWeight: 600 }}>
              {resource.notesCount} notes
            </span>
          </div>
        )}
      </div>

      {/* Resource actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          flexShrink: 0,
          marginLeft: 'auto',
        }}
      >
        <Link
          to={`/resources/${resource.id}`}
          className="btn btn-secondary btn-sm"
          title="View resource details"
        >
          View
        </Link>

        {isFile && (
          <a
            href={resourceService.getFileDownloadUrl(resource.id, true)}
            download
            className="btn btn-ghost btn-sm"
            title="Download file"
            aria-label="Download file"
          >
            <Download size={16} />
          </a>
        )}

        {isExternalLink && (
          <a
            href={resource.link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
            title="Open external link"
            aria-label="Open external link"
          >
            <ExternalLink size={16} />
          </a>
        )}

        <Link
          to={`/resources/${resource.id}/edit`}
          className="btn btn-ghost btn-sm"
          title="Edit resource"
          aria-label="Edit resource"
        >
          <Edit2 size={16} />
        </Link>

        <button
          type="button"
          onClick={() => onDelete(resource)}
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--danger, #dc2626)' }}
          title="Delete resource"
          aria-label="Delete resource"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}