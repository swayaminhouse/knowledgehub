import React, { useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  UploadCloud,
  Link2,
  CheckCircle,
  AlertCircle,
  X,
  Globe,
  Video,
} from 'lucide-react';
import { resourceService } from '../services/resourceService';

export function AddResource() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('tab') === 'link' ? 'link' : 'upload';
  const [activeTab, setActiveTab] = useState(initialTab);

  // File upload state
  const [file, setFile] = useState(null);
  const [fileTitle, setFileTitle] = useState('');
  const [fileDescription, setFileDescription] = useState('');
  const [fileSubject, setFileSubject] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // External link state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkDescription, setLinkDescription] = useState('');
  const [linkSubject, setLinkSubject] = useState('');
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [detectedProvider, setDetectedProvider] = useState('');

  // Feedback messages
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleSelectedFile(e.target.files[0]);
    }
  };

  const handleSelectedFile = (selected) => {
    setError('');

    const maxMB = 50;

    if (selected.size > maxMB * 1024 * 1024) {
      setError(`File size exceeds ${maxMB}MB limit.`);
      return;
    }

    setFile(selected);

    if (!fileTitle) {
      const cleanName = selected.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]/g, ' ');

      setFileTitle(
        cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
      );
    }
  };

  const handleUrlChange = (e) => {
    const val = e.target.value;
    setLinkUrl(val);

    try {
      const parsed = new URL(val);

      if (
        parsed.hostname.includes('youtube.com') ||
        parsed.hostname.includes('youtu.be')
      ) {
        setDetectedProvider('YouTube Video / Playlist');
      } else if (parsed.hostname.includes('github.com')) {
        setDetectedProvider('GitHub Repository');
      } else if (
        parsed.hostname.includes('coursera.org') ||
        parsed.hostname.includes('udemy.com')
      ) {
        setDetectedProvider('Online Course');
      } else {
        setDetectedProvider(parsed.hostname.replace(/^www\./, ''));
      }
    } catch {
      setDetectedProvider('');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError('Please choose or drag-and-drop a file to upload.');
      return;
    }

    if (!fileTitle.trim()) {
      setError('Please provide a resource title.');
      return;
    }

    setError('');
    setSuccess('');
    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', fileTitle.trim());
    formData.append('description', fileDescription.trim());

    if (fileSubject.trim()) {
      formData.append('subject', fileSubject.trim());
    }

    try {
      const res = await resourceService.uploadResource(
        formData,
        (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(percent);
          }
        }
      );

      setSuccess('Document uploaded successfully to your library!');

      setTimeout(() => {
        navigate(`/resources/${res.data.resource.id}`);
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'File upload failed. Please try again.'
      );
      setIsUploading(false);
    }
  };

  const handleLinkSubmit = async (e) => {
    e.preventDefault();

    if (!linkUrl.trim()) {
      setError('Please provide a valid URL.');
      return;
    }

    if (!linkTitle.trim()) {
      setError('Please enter a title for this learning resource.');
      return;
    }

    setError('');
    setSuccess('');
    setIsSavingLink(true);

    try {
      const res = await resourceService.createLinkResource({
        title: linkTitle.trim(),
        url: linkUrl.trim(),
        description: linkDescription.trim(),
        subject: linkSubject.trim() || null,
      });

      setSuccess('Learning link saved successfully!');

      setTimeout(() => {
        navigate(`/resources/${res.data.resource.id}`);
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Failed to save link. Ensure the URL is valid.'
      );
      setIsSavingLink(false);
    }
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        width: '100%',
        maxWidth: '820px',
        margin: '0 auto',
        paddingBottom: '2rem',
      }}
    >
      {/* Page heading */}
      <header style={{ marginBottom: '1.75rem' }}>
        <h1
          style={{
            fontSize: '1.75rem',
            color: '#003c52',
            fontWeight: 700,
            marginBottom: '0.5rem',
          }}
        >
          Add Learning Resource
        </h1>

        <p
          style={{
            fontSize: '0.9rem',
            color: 'var(--text-muted, #5b6577)',
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          Store educational documents or bookmark online video lectures,
          tutorials, and courses.
        </p>
      </header>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Resource type"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          backgroundColor: 'var(--surface, #ffffff)',
          border: '1px solid var(--border, #dbe5ef)',
          borderRadius: 'var(--radius-lg, 12px)',
          padding: '0.4rem',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow-xs, 0 1px 2px rgba(0,0,0,0.05))',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'upload'}
          onClick={() => {
            setActiveTab('upload');
            setError('');
            setSuccess('');
          }}
          className={`btn ${activeTab === 'upload' ? 'btn-primary' : 'btn-ghost'
            }`}
          style={{
            flex: '1 1 220px',
            justifyContent: 'center',
            borderRadius: 'var(--radius-md, 8px)',
          }}
        >
          <UploadCloud size={18} />
          <span>Upload File or Document</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'link'}
          onClick={() => {
            setActiveTab('link');
            setError('');
            setSuccess('');
          }}
          className={`btn ${activeTab === 'link' ? 'btn-primary' : 'btn-ghost'
            }`}
          style={{
            flex: '1 1 220px',
            justifyContent: 'center',
            borderRadius: 'var(--radius-md, 8px)',
          }}
        >
          <Link2 size={18} />
          <span>Save External Learning Link</span>
        </button>
      </div>

      {/* Feedback alerts */}
      {error && (
        <div
          className="alert alert-error"
          role="alert"
          style={{ marginBottom: '1rem' }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          className="alert alert-success"
          role="status"
          style={{ marginBottom: '1rem' }}
        >
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* File upload tab */}
      {activeTab === 'upload' && (
        <section className="card" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}>
          <form onSubmit={handleUploadSubmit}>
            {/* Dropzone */}
            <div
              className={`dropzone ${dragActive ? 'active' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label="Choose a file or drag and drop it here"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              style={{
                marginBottom: '1.5rem',
                cursor: 'pointer',
                borderColor: dragActive
                  ? 'var(--primary, #003c52)'
                  : undefined,
                backgroundColor: dragActive
                  ? 'var(--primary-light, #eaf3f5)'
                  : undefined,
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                style={{ display: 'none' }}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,.markdown,.jpg,.jpeg,.png,.webp,.gif,.svg,.mp3,.mp4"
              />

              <div className="dropzone-icon">
                <UploadCloud size={26} />
              </div>

              {file ? (
                <div style={{ textAlign: 'center', maxWidth: '100%' }}>
                  <div
                    style={{
                      fontWeight: 600,
                      color: 'var(--primary, #003c52)',
                      fontSize: '1rem',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {file.name}
                  </div>

                  <div
                    style={{
                      fontSize: '0.825rem',
                      color: 'var(--text-muted, #5b6577)',
                      marginTop: '0.25rem',
                    }}
                  >
                    {(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to
                    upload
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                    className="btn btn-ghost"
                    style={{
                      color: 'var(--danger, #dc2626)',
                      fontSize: '0.8rem',
                      marginTop: '0.5rem',
                      padding: '0.35rem 0.6rem',
                    }}
                  >
                    <X size={14} />
                    Remove file
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <span
                      style={{
                        fontWeight: 600,
                        color: 'var(--primary, #003c52)',
                      }}
                    >
                      Click to upload
                    </span>{' '}
                    or drag and drop
                  </div>

                  <p
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-muted, #5b6577)',
                      marginTop: '0.5rem',
                    }}
                  >
                    PDF, Word, Excel, PowerPoint, CSV, Markdown, TXT, or Images
                    (Max 50MB)
                  </p>
                </>
              )}
            </div>

            {/* Upload progress */}
            {isUploading && (
              <div style={{ marginBottom: '1.5rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted, #5b6577)',
                    marginBottom: '0.4rem',
                  }}
                >
                  <span>Uploading to server...</span>
                  <span>{uploadProgress}%</span>
                </div>

                <div
                  role="progressbar"
                  aria-label="File upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress}
                  style={{
                    width: '100%',
                    height: '7px',
                    backgroundColor: 'var(--border, #dbe5ef)',
                    borderRadius: '999px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${uploadProgress}%`,
                      height: '100%',
                      background: 'var(--gradient-primary, #003c52)',
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="file-resource-title">
                Resource Title <span aria-hidden="true">*</span>
              </label>
              <input
                id="file-resource-title"
                type="text"
                placeholder="e.g., Deep Learning Architecture Notes, Financial Model Q3"
                value={fileTitle}
                onChange={(e) => setFileTitle(e.target.value)}
                style={{ fontWeight: 700 }}
                className="form-input"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="file-resource-subject">
                Subject / Topic <span className="text-muted">(Optional)</span>
              </label>
              <input
                id="file-resource-subject"
                type="text"
                placeholder="e.g., Machine Learning, Biology, Corporate Finance"
                value={fileSubject}
                onChange={(e) => setFileSubject(e.target.value)}
                style={{ fontWeight: 700 }}
                className="form-input"
              />
              <span className="form-help">
                Descriptive label to help identify and search your material.
              </span>
            </div>

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="file-resource-description"
              >
                Description <span className="text-muted">(Optional)</span>
              </label>
              <textarea
                id="file-resource-description"
                placeholder="Summarize key learning objectives or context of this document..."
                value={fileDescription}
                onChange={(e) => setFileDescription(e.target.value)}
                style={{ fontWeight: 700 }}
                className="form-textarea"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={isUploading}
            >
              {isUploading
                ? `Uploading (${uploadProgress}%)`
                : 'Upload and Save to Library'}
            </button>
          </form>
        </section>
      )}

      {/* External link tab */}
      {activeTab === 'link' && (
        <section className="card" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)' }}>
          <form onSubmit={handleLinkSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="external-resource-url">
                External Learning URL <span aria-hidden="true">*</span>
              </label>

              <div style={{ position: 'relative' }}>
                <Link2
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
                  id="external-resource-url"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or https://documentation.org"
                  value={linkUrl}
                  onChange={handleUrlChange}
                  className="form-input"
                  style={{ paddingLeft: '2.5rem' }}
                  required
                />
              </div>

              {detectedProvider && (
                <div
                  style={{
                    marginTop: '0.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.8rem',
                    color: 'var(--accent, #03704e)',
                  }}
                >
                  {detectedProvider.includes('YouTube') ? (
                    <Video size={15} />
                  ) : (
                    <Globe size={15} />
                  )}
                  <span>
                    Detected Provider: <strong>{detectedProvider}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="link-resource-title">
                Resource Title <span aria-hidden="true">*</span>
              </label>
              <input
                id="link-resource-title"
                type="text"
                placeholder="e.g., MIT 18.06 Linear Algebra Lecture 1"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                style={{ fontWeight: 700 }}
                className="form-input"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="link-resource-subject">
                Subject / Topic <span className="text-muted">(Optional)</span>
              </label>
              <input
                id="link-resource-subject"
                type="text"
                placeholder="e.g., Mathematics, Computer Science, Economics"
                value={linkSubject}
                onChange={(e) => setLinkSubject(e.target.value)}
                style={{ fontWeight: 700 }}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label
                className="form-label"
                htmlFor="link-resource-description"
              >
                Description <span className="text-muted">(Optional)</span>
              </label>
              <textarea
                id="link-resource-description"
                placeholder="Briefly describe what this tutorial or course covers..."
                value={linkDescription}
                onChange={(e) => setLinkDescription(e.target.value)}
                style={{ fontWeight: 700 }}
                className="form-textarea"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={isSavingLink}
            >
              {isSavingLink
                ? 'Saving...'
                : 'Save Learning Link to Library'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}