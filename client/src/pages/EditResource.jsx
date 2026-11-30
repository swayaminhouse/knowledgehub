import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Link2,
  AlertCircle,
  CheckCircle,
  FileText,
} from 'lucide-react';

import { resourceService } from '../services/resourceService';

export function EditResource() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [resource, setResource] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [url, setUrl] = useState('');

  const [fileContent, setFileContent] = useState('');
  const [contentLoaded, setContentLoaded] = useState(false);
  const [contentError, setContentError] = useState('');

  const [replacementFile, setReplacementFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadResource() {
      setLoading(true);
      setError('');
      setContentError('');
      setContentLoaded(false);

      try {
        const res = await resourceService.getResource(id);

        if (!isMounted) return;

        if (!res.success || !res.data?.resource) {
          setError('Resource could not be found.');
          setLoading(false);
          return;
        }

        const currentResource = res.data.resource;

        setResource(currentResource);
        setTitle(currentResource.title || '');
        setDescription(currentResource.description || '');
        setSubject(currentResource.subject || '');
        setUrl(currentResource.link?.url || '');

        const originalName = currentResource.file?.originalName || '';
        const lowerName = originalName.toLowerCase();
        const mimeType = (currentResource.file?.mimeType || '').toLowerCase();

        const isTxt =
          lowerName.endsWith('.txt') || mimeType.includes('text/plain');

        const isCsv =
          lowerName.endsWith('.csv') || mimeType.includes('text/csv');

        if (currentResource.file?.id && (isTxt || isCsv)) {
          try {
            const fileUrl = resourceService.getFileDownloadUrl(id);
            const fileResponse = await fetch(fileUrl);

            if (!fileResponse.ok) {
              throw new Error('Could not load the file contents.');
            }

            const text = await fileResponse.text();

            if (isMounted) {
              setFileContent(text);
              setContentLoaded(true);
            }
          } catch {
            if (isMounted) {
              setContentError(
                'Unable to load the file contents. You can still upload a replacement file.'
              );
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
            'Failed to load resource for editing.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadResource();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const isFile = Boolean(resource?.file?.id);
  const isLink = Boolean(resource?.link?.url);

  const originalFileName = resource?.file?.originalName || '';
  const lowerFileName = originalFileName.toLowerCase();
  const mimeType = (resource?.file?.mimeType || '').toLowerCase();

  const isTxtFile =
    lowerFileName.endsWith('.txt') || mimeType.includes('text/plain');

  const isCsvFile =
    lowerFileName.endsWith('.csv') || mimeType.includes('text/csv');

  const isEditableTextFile = isFile && (isTxtFile || isCsvFile);

  const currentFileSize = Number(resource?.file?.fileSize || 0);
  const replacementFileSize = Number(replacementFile?.size || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setError('Title cannot be empty.');
      return;
    }

    if (isLink && !url.trim()) {
      setError('Please enter the external learning URL.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();

      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('subject', subject.trim());

      if (isEditableTextFile && contentLoaded && !replacementFile) {
        // Save edited TXT/CSV content as a replacement file.
        const fileType =
          mimeType ||
          (isCsvFile ? 'text/csv' : 'text/plain');

        const editedFile = new File(
          [fileContent],
          originalFileName || (isCsvFile ? 'edited.csv' : 'edited.txt'),
          { type: fileType }
        );

        formData.append('file', editedFile);

        await resourceService.updateResource(id, formData, true);
      } else if (replacementFile) {
        // Preserve the existing option to upload a replacement file.
        formData.append('file', replacementFile);

        await resourceService.updateResource(id, formData, true);
      } else {
        const payload = {
          title: title.trim(),
          description: description.trim(),
          subject: subject.trim() || null,
        };

        if (isLink) {
          payload.url = url.trim();
        }

        await resourceService.updateResource(id, payload, false);
      }

      setSuccess('Resource updated successfully.');

      setTimeout(() => {
        navigate(`/resources/${id}`);
      }, 900);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to update resource.'
      );
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div
        className="animate-fade-in"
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
        <p style={{ margin: 0 }}>Loading resource...</p>
      </div>
    );
  }

  if (!resource && error) {
    return (
      <div className="alert alert-error" role="alert">
        {error}
      </div>
    );
  }

  return (
    <div
      className="animate-fade-in"
      style={{
        width: '100%',
        maxWidth: '780px',
        margin: '0 auto',
        paddingBottom: '2rem',
      }}
    >
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          to={`/resources/${id}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            color: 'var(--text-muted, #5b6577)',
            fontSize: '0.9rem',
            fontWeight: 600,
            textDecoration: 'none',
            marginBottom: '0.9rem',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Resource</span>
        </Link>

        <h1
          style={{
            margin: 0,
            color: 'var(--text, #1d1d1d)',
            fontSize: 'clamp(1.5rem, 3vw, 1.85rem)',
            fontWeight: 700,
            letterSpacing: '-0.025em',
          }}
        >
          Edit Learning Resource
        </h1>

        <p
          style={{
            margin: '0.45rem 0 0',
            color: 'var(--text-muted, #5b6577)',
            fontSize: '0.95rem',
          }}
        >
          Edit resource details and, for TXT or CSV files, update the file
          contents directly.
        </p>
      </div>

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
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          className="alert alert-success"
          role="status"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.65rem',
            marginBottom: '1rem',
          }}
        >
          <CheckCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{success}</span>
        </div>
      )}

      <div
        className="card"
        style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="resource-title">
              Resource Title <span aria-hidden="true">*</span>
            </label>
            <input
              id="resource-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="form-input"
              placeholder="Enter a descriptive title"
              required
              maxLength={200}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="resource-subject">
              Subject / Topic
            </label>
            <input
              id="resource-subject"
              type="text"
              placeholder="e.g., Computer Science, Mathematics"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="resource-description">
              Description
            </label>
            <textarea
              id="resource-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="form-textarea"
              placeholder="Add a short description of this learning resource"
              style={{ minHeight: '120px', resize: 'vertical' }}
            />
          </div>

          {isLink && (
            <div className="form-group">
              <label className="form-label" htmlFor="resource-url">
                External Learning URL <span aria-hidden="true">*</span>
              </label>

              <div style={{ position: 'relative' }}>
                <Link2
                  size={18}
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
                  id="resource-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  placeholder="https://example.com/resource"
                  required
                />
              </div>
            </div>
          )}

          {isFile && (
            <div
              className="form-group"
              style={{
                marginTop: '1.75rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid var(--border, #dbe5ef)',
              }}
            >
              <label className="form-label">
                Current File
              </label>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  padding: '0.9rem 1rem',
                  marginBottom: '1rem',
                  background: 'var(--bg-alt, #f7f9fc)',
                  border: '1px solid var(--border, #dbe5ef)',
                  borderRadius: 'var(--radius-md, 10px)',
                }}
              >
                <FileText
                  size={20}
                  style={{
                    flexShrink: 0,
                    marginTop: 2,
                    color: 'var(--primary, #003c52)',
                  }}
                />

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      color: 'var(--text, #1d1d1d)',
                      fontSize: '0.9rem',
                      fontWeight: 600,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {originalFileName || 'Current stored file'}
                  </div>

                  <div
                    style={{
                      marginTop: '0.25rem',
                      color: 'var(--text-muted, #5b6577)',
                      fontSize: '0.8rem',
                    }}
                  >
                    {(currentFileSize / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </div>
              </div>

              {isEditableTextFile && (
                <div className="form-group">
                  <label className="form-label" htmlFor="file-content">
                    Edit File Content
                  </label>

                  {contentError ? (
                    <div
                      className="alert alert-error"
                      role="alert"
                      style={{ marginBottom: '0.75rem' }}
                    >
                      {contentError}
                    </div>
                  ) : contentLoaded ? (
                    <>
                      <textarea
                        id="file-content"
                        value={fileContent}
                        onChange={(e) => setFileContent(e.target.value)}
                        spellCheck={false}
                        className="form-textarea"
                        style={{
                          minHeight: '320px',
                          resize: 'vertical',
                          fontFamily: 'var(--font-mono, monospace)',
                          fontSize: '0.875rem',
                          lineHeight: 1.6,
                          whiteSpace: 'pre',
                          overflowX: 'auto',
                        }}
                      />

                      <small
                        style={{
                          display: 'block',
                          marginTop: '0.5rem',
                          color: 'var(--text-muted, #5b6577)',
                          fontSize: '0.8rem',
                        }}
                      >
                        Edit the content above, then click Save Changes.
                        {isCsvFile
                          ? ' Keep the comma-separated format and any required quotation marks.'
                          : ''}
                      </small>
                    </>
                  ) : (
                    <p style={{ color: 'var(--text-muted, #5b6577)' }}>
                      Loading file content...
                    </p>
                  )}
                </div>
              )}

              <div
                style={{
                  marginTop: '1.5rem',
                  paddingTop: '1.25rem',
                  borderTop: '1px solid var(--border, #dbe5ef)',
                }}
              >
                <label className="form-label" htmlFor="replacement-file">
                  Or Upload a Replacement File (Optional)
                </label>

                <input
                  id="replacement-file"
                  type="file"
                  onChange={(e) =>
                    setReplacementFile(e.target.files?.[0] || null)
                  }
                  className="form-input"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.txt,.csv"
                />

                {replacementFile && (
                  <div
                    style={{
                      marginTop: '0.65rem',
                      padding: '0.75rem 0.9rem',
                      borderRadius: 'var(--radius-md, 10px)',
                      background: 'var(--accent-light, #eaf5ef)',
                      color: 'var(--accent, #03704e)',
                      fontSize: '0.85rem',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <strong>Replacement selected:</strong>{' '}
                    {replacementFile.name}
                    <div style={{ marginTop: '0.2rem' }}>
                      {(replacementFileSize / (1024 * 1024)).toFixed(2)} MB
                    </div>
                    <small>
                      The selected replacement file will be saved instead of
                      the edited text above.
                    </small>
                  </div>
                )}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginTop: '2rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border, #dbe5ef)',
            }}
          >
            <Link
              to={`/resources/${id}`}
              className="btn btn-secondary"
              style={{ textDecoration: 'none' }}
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || (isEditableTextFile && !contentLoaded && !replacementFile)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                opacity: saving ? 0.7 : 1,
                cursor: saving ? 'not-allowed' : 'pointer',
              }}
            >
              <Save size={16} />
              <span>{saving ? 'Saving Changes...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}