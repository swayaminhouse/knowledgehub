import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ExternalLink,
  Download,
  Maximize2,
  Minimize2,
  FileText,
  FileSpreadsheet,
  Presentation,
  File,
  AlertCircle,
} from 'lucide-react';

import { resourceService } from '../../services/resourceService';

// Extract YouTube video or playlist ID
function getYouTubeEmbedUrl(url) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes('youtu.be')) {
      const videoId = parsed.pathname.slice(1);
      return `https://www.youtube.com/embed/${videoId}`;
    }

    if (parsed.hostname.includes('youtube.com')) {
      const videoId = parsed.searchParams.get('v');
      const playlistId = parsed.searchParams.get('list');

      if (playlistId && !videoId) {
        return `https://www.youtube.com/embed/videoseries?list=${playlistId}`;
      }

      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}${playlistId ? `?list=${playlistId}` : ''
          }`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

// Parse CSV text while supporting quoted values and commas inside quotes
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"' && insideQuotes && nextChar === '"') {
      cell += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === ',' && !insideQuotes) {
      row.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }

      row.push(cell);

      if (row.some((value) => value.trim() !== '')) {
        rows.push(row);
      }

      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  row.push(cell);

  if (row.some((value) => value.trim() !== '')) {
    rows.push(row);
  }

  return rows;
}

function PreviewShell({
  label,
  title,
  downloadUrl,
  backgroundColor = 'var(--surface, #ffffff)',
  contentStyle = {},
  children,
}) {
  const containerRef = useRef(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isOverlayFullscreen, setIsOverlayFullscreen] = useState(false);

  const isFullscreen = isNativeFullscreen || isOverlayFullscreen;

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsNativeFullscreen(document.fullscreenElement === containerRef.current);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!isOverlayFullscreen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOverlayFullscreen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOverlayFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreen) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore exit errors
        }
      }
      setIsOverlayFullscreen(false);
      return;
    }

    const element = containerRef.current;
    if (element && element.requestFullscreen) {
      try {
        await element.requestFullscreen();
        return;
      } catch {
        // Fall back to in-app fullscreen overlay if browser blocks native fullscreen
      }
    }

    setIsOverlayFullscreen(true);
  }, [isFullscreen]);

  const shellStyle = isOverlayFullscreen
    ? {
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        width: '100vw',
        height: '100vh',
        borderRadius: 0,
        border: 'none',
        backgroundColor,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }
    : isNativeFullscreen
      ? {
          width: '100%',
          height: '100%',
          borderRadius: 0,
          border: 'none',
          backgroundColor,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }
      : {
          backgroundColor,
          border: '1px solid var(--border, #dbe5ef)',
          borderRadius: 'var(--radius-lg, 12px)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        };

  return (
    <div ref={containerRef} style={shellStyle}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.75rem 1rem',
          backgroundColor: 'var(--surface, #ffffff)',
          borderBottom: '1px solid var(--border, #dbe5ef)',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--text-muted, #5b6577)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '65%',
          }}
          title={isFullscreen && title ? title : label}
        >
          {isFullscreen && title ? title : label}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download
              className="btn btn-secondary btn-sm"
            >
              <Download size={14} />
              <span>Download</span>
            </a>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="btn btn-secondary btn-sm"
            aria-label={isFullscreen ? 'Exit full screen' : 'View in full screen'}
            title={isFullscreen ? 'Exit full screen (Esc)' : 'View in full screen'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
          </button>
        </div>
      </div>

      <div
        style={{
          flex: isFullscreen ? 1 : undefined,
          minHeight: isFullscreen ? 0 : undefined,
          display: 'flex',
          flexDirection: 'column',
          ...contentStyle,
        }}
      >
        {typeof children === 'function' ? children({ isFullscreen }) : children}
      </div>
    </div>
  );
}

export function ResourcePreview({ resource }) {
  const [textContent, setTextContent] = useState('');
  const [loadingText, setLoadingText] = useState(false);
  const [textError, setTextError] = useState(false);

  const isFile = !!resource.file?.id;
  const isLink = !!resource.link?.url;

  const fileUrl = isFile
    ? resourceService.getFileDownloadUrl(resource.id)
    : null;

  const mimeType = (resource.file?.mimeType || '').toLowerCase();
  const fileName = (resource.file?.originalName || '').toLowerCase();

  const isCsvFile =
    fileName.endsWith('.csv') || mimeType.includes('text/csv');

  const isTxtFile =
    fileName.endsWith('.txt') || mimeType.includes('text/plain');

  const isTextFile = isTxtFile || isCsvFile;

  // Load TXT and CSV files for in-browser preview
  useEffect(() => {
    if (!isFile || !isTextFile || !fileUrl) {
      setTextContent('');
      setLoadingText(false);
      setTextError(false);
      return;
    }

    let isActive = true;

    setLoadingText(true);
    setTextError(false);

    fetch(fileUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Unable to load document content.');
        }

        return response.text();
      })
      .then((text) => {
        if (isActive) {
          setTextContent(text);
          setLoadingText(false);
        }
      })
      .catch(() => {
        if (isActive) {
          setTextError(true);
          setLoadingText(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [isFile, isTextFile, fileUrl]);

  const panelStyle = {
    backgroundColor: 'var(--surface, #ffffff)',
    border: '1px solid var(--border, #dbe5ef)',
    borderRadius: 'var(--radius-lg, 12px)',
    color: 'var(--text, #003c52)',
  };

  const mutedTextStyle = {
    color: 'var(--text-muted, #5b6577)',
  };

  // 1. External YouTube or website link
  if (isLink) {
    const youtubeEmbed = getYouTubeEmbedUrl(resource.link.url);

    if (youtubeEmbed) {
      return (
        <PreviewShell
          label="Video Preview"
          title={resource.title}
          backgroundColor="#000000"
        >
          {({ isFullscreen }) => (
            <div
              style={{
                position: 'relative',
                paddingBottom: isFullscreen ? 0 : '56.25%',
                height: isFullscreen ? '100%' : 0,
                flex: isFullscreen ? 1 : undefined,
              }}
            >
              <iframe
                src={youtubeEmbed}
                title={resource.title}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  border: 0,
                }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </PreviewShell>
      );
    }

    // Generic website or course link
    return (
      <div
        className="card"
        style={{
          ...panelStyle,
          padding: '2.5rem 2rem',
          textAlign: 'center',
          backgroundColor: 'var(--bg-alt, #f7f9fc)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            backgroundColor: 'var(--primary-light, #eaf3f5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary, #003c52)',
          }}
        >
          <ExternalLink size={26} />
        </div>

        <div>
          <h4
            style={{
              fontSize: '1.1rem',
              color: 'var(--text, #003c52)',
              marginBottom: '0.25rem',
            }}
          >
            External Learning Resource
          </h4>

          <p style={{ ...mutedTextStyle, fontSize: '0.9rem' }}>
            Provider: <strong>{resource.link.provider || 'Web'}</strong>
          </p>

          <p
            style={{
              ...mutedTextStyle,
              fontSize: '0.825rem',
              wordBreak: 'break-all',
              marginTop: '0.25rem',
              maxWidth: 600,
            }}
          >
            {resource.link.url}
          </p>
        </div>

        <a
          href={resource.link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ marginTop: '0.5rem' }}
        >
          <ExternalLink size={16} />
          <span>Open External Website</span>
        </a>
      </div>
    );
  }

  // 2. Uploaded images
  const isImage =
    mimeType.startsWith('image/') ||
    ['.jpg', '.jpeg', '.png', '.webp', '.gif'].some((ext) =>
      fileName.endsWith(ext)
    );

  if (isFile && isImage) {
    return (
      <PreviewShell
        label={resource.file?.originalName || 'Image Preview'}
        title={resource.title}
        downloadUrl={resourceService.getFileDownloadUrl(resource.id, true)}
        backgroundColor="var(--bg-alt, #f7f9fc)"
      >
        {({ isFullscreen }) => (
          <div
            style={{
              padding: '1rem',
              textAlign: 'center',
              maxHeight: isFullscreen ? 'none' : '600px',
              height: isFullscreen ? '100%' : undefined,
              flex: isFullscreen ? 1 : undefined,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <img
              src={fileUrl}
              alt={resource.title}
              style={{
                maxWidth: '100%',
                maxHeight: isFullscreen ? '100%' : '560px',
                objectFit: 'contain',
                borderRadius: 'var(--radius-md, 8px)',
                boxShadow: 'var(--shadow-sm)',
              }}
            />
          </div>
        )}
      </PreviewShell>
    );
  }

  // 3. Uploaded video (for previously uploaded resources)
  const isVideo =
    mimeType.startsWith('video/') ||
    fileName.endsWith('.mp4') ||
    fileName.endsWith('.webm');

  if (isFile && isVideo) {
    return (
      <PreviewShell
        label={resource.file?.originalName || 'Video Preview'}
        title={resource.title}
        downloadUrl={resourceService.getFileDownloadUrl(resource.id, true)}
        backgroundColor="#000000"
      >
        {({ isFullscreen }) => (
          <div
            style={{
              flex: isFullscreen ? 1 : undefined,
              height: isFullscreen ? '100%' : undefined,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 0,
            }}
          >
            <video
              controls
              style={{
                width: '100%',
                maxHeight: isFullscreen ? '100%' : '560px',
                height: isFullscreen ? '100%' : undefined,
                display: 'block',
              }}
            >
              <source src={fileUrl} type={mimeType || 'video/mp4'} />
              Your browser does not support the video tag.
            </video>
          </div>
        )}
      </PreviewShell>
    );
  }

  // 4. Uploaded audio (for previously uploaded resources)
  const isAudio =
    mimeType.startsWith('audio/') ||
    fileName.endsWith('.mp3') ||
    fileName.endsWith('.wav') ||
    fileName.endsWith('.ogg');

  if (isFile && isAudio) {
    return (
      <PreviewShell
        label={resource.file?.originalName || 'Audio Resource'}
        title={resource.title}
        downloadUrl={resourceService.getFileDownloadUrl(resource.id, true)}
      >
        {({ isFullscreen }) => (
          <div
            style={{
              padding: '2rem',
              textAlign: 'center',
              flex: isFullscreen ? 1 : undefined,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <h4
              style={{
                color: 'var(--text, #003c52)',
                marginBottom: '1rem',
              }}
            >
              Audio Resource
            </h4>

            <audio controls style={{ width: '100%', maxWidth: '500px' }}>
              <source src={fileUrl} type={mimeType} />
              Your browser does not support the audio element.
            </audio>
          </div>
        )}
      </PreviewShell>
    );
  }

  // 5. PDF document preview
  if (isFile && (fileName.endsWith('.pdf') || mimeType === 'application/pdf')) {
    return (
      <PreviewShell
        label={resource.file?.originalName || 'PDF Preview'}
        title={resource.title}
        downloadUrl={resourceService.getFileDownloadUrl(resource.id, true)}
        backgroundColor="var(--bg-alt, #f7f9fc)"
      >
        {({ isFullscreen }) => (
          <div
            style={{
              height: isFullscreen ? '100%' : '650px',
              flex: isFullscreen ? 1 : undefined,
              minHeight: 0,
            }}
          >
            <iframe
              src={`${fileUrl}#toolbar=1&navpanes=0`}
              title={resource.title}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
              }}
            />
          </div>
        )}
      </PreviewShell>
    );
  }

  // 6. TXT and CSV preview
  if (isFile && isTextFile) {
    const csvRows = isCsvFile ? parseCsv(textContent) : [];

    return (
      <PreviewShell
        label={isCsvFile ? 'CSV Table Preview' : 'Text File Preview'}
        title={resource.title}
        downloadUrl={resourceService.getFileDownloadUrl(resource.id, true)}
      >
        {({ isFullscreen }) => (
          <div
            style={{
              padding: '1.5rem',
              maxHeight: isFullscreen ? 'none' : '550px',
              flex: isFullscreen ? 1 : undefined,
              minHeight: 0,
              overflowY: 'auto',
            }}
          >

        {loadingText ? (
          <p style={mutedTextStyle}>Loading file content...</p>
        ) : textError ? (
          <p
            role="alert"
            style={{
              color: 'var(--danger, #dc2626)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            Unable to load file content. You can download the file instead.
          </p>
        ) : isCsvFile ? (
          <div style={{ overflowX: 'auto' }}>
            {csvRows.length > 0 ? (
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.875rem',
                  textAlign: 'left',
                }}
              >
                <tbody>
                  {csvRows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => {
                        const CellTag = rowIndex === 0 ? 'th' : 'td';

                        return (
                          <CellTag
                            key={cellIndex}
                            style={{
                              padding: '10px 12px',
                              border: '1px solid var(--border, #dbe5ef)',
                              backgroundColor:
                                rowIndex === 0
                                  ? 'var(--bg-alt, #f7f9fc)'
                                  : 'var(--surface, #ffffff)',
                              color: 'var(--text, #003c52)',
                              fontWeight: rowIndex === 0 ? 600 : 400,
                              whiteSpace: 'pre-wrap',
                            }}
                          >
                            {cell}
                          </CellTag>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p style={mutedTextStyle}>
                {loadingText ? 'Loading CSV file...' : 'This CSV file is empty.'}
              </p>
            )}
          </div>
        ) : (
          <pre
            style={{
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '0.875rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              color: 'var(--text, #003c52)',
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {textContent || 'Empty text file.'}
          </pre>
        )}
          </div>
        )}
      </PreviewShell>
    );
  }

  // 7. Fallback for unsupported or previously uploaded formats
  const getDocIcon = () => {
    if (fileName.endsWith('.doc') || fileName.endsWith('.docx')) {
      return <FileText size={32} color="var(--primary, #003c52)" />;
    }

    if (
      fileName.endsWith('.xls') ||
      fileName.endsWith('.xlsx') ||
      fileName.endsWith('.csv')
    ) {
      return <FileSpreadsheet size={32} color="var(--accent, #03704e)" />;
    }

    if (fileName.endsWith('.ppt') || fileName.endsWith('.pptx')) {
      return <Presentation size={32} color="var(--warning, #b7791f)" />;
    }

    return <File size={32} color="var(--text-muted, #5b6577)" />;
  };

  return (
    <div
      className="card"
      style={{
        ...panelStyle,
        padding: '3rem 2rem',
        textAlign: 'center',
        backgroundColor: 'var(--bg-alt, #f7f9fc)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1rem',
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 'var(--radius-lg, 12px)',
          backgroundColor: 'var(--surface, #ffffff)',
          border: '1px solid var(--border, #dbe5ef)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {getDocIcon()}
      </div>

      <div>
        <h4
          style={{
            fontSize: '1.1rem',
            color: 'var(--text, #003c52)',
            marginBottom: '0.25rem',
            overflowWrap: 'anywhere',
          }}
        >
          {resource.file?.originalName}
        </h4>

        <p
          style={{
            ...mutedTextStyle,
            fontSize: '0.875rem',
            lineHeight: 1.6,
          }}
        >
          {resource.file?.fileSize
            ? `${(resource.file.fileSize / (1024 * 1024)).toFixed(2)} MB • `
            : ''}
          In-browser preview is not supported for this file format. You can
          download and open it on your device.
        </p>
      </div>

      <a
        href={resourceService.getFileDownloadUrl(resource.id, true)}
        download
        className="btn btn-primary"
        style={{ marginTop: '0.5rem' }}
      >
        <Download size={16} />
        <span>Download File</span>
      </a>
    </div>
  );
}