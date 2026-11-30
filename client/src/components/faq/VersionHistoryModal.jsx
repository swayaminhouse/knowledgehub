import React, { useState } from 'react';
import {
  History,
  X,
  CheckCircle2,
  Calendar,
  User,
  GitCommit,
  ArrowRightLeft,
} from 'lucide-react';

export function VersionHistoryModal({
  isOpen,
  onClose,
  title = 'Version History',
  itemType = 'problem', // 'problem' or 'solution'
  currentVersion = '1.1',
  versionHistory = [],
}) {
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareTargetVersion, setCompareTargetVersion] = useState(null);

  if (!isOpen) return null;

  const activeVersion =
    selectedVersion ||
    versionHistory[0] || {
      version: currentVersion,
      contributor: 'Author',
      updatedAt: new Date().toISOString(),
      changeDescription: 'Initial published version',
      status: 'Approved',
      snapshot: {},
    };

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="faq-modal-overlay" onClick={onClose}>
      <div
        className="faq-modal-container faq-version-history-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="faq-modal-header">
          <div className="faq-modal-title-wrap">
            <History size={20} className="text-primary" />
            <div>
              <h3>{title}</h3>
              <p className="faq-modal-subtitle">
                Immutable audit trail for {itemType === 'problem' ? 'problem description and diagnosis' : 'technical solution'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="faq-modal-close-btn"
            aria-label="Close version history"
          >
            <X size={18} />
          </button>
        </div>

        <div className="faq-vh-toolbar">
          <div className="faq-vh-current-badge">
            <CheckCircle2 size={15} className="text-success" />
            <span>
              Current Published: <strong>v{currentVersion}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setCompareMode(!compareMode);
              if (!compareTargetVersion && versionHistory.length > 1) {
                setCompareTargetVersion(versionHistory[1]);
              }
            }}
            className={`btn btn-sm ${compareMode ? 'btn-primary' : 'btn-outline'}`}
          >
            <ArrowRightLeft size={14} />
            <span>{compareMode ? 'Exit Comparison' : 'Compare Versions'}</span>
          </button>
        </div>

        <div className="faq-vh-content-grid">
          {/* Left Column: Version Timeline */}
          <div className="faq-vh-timeline-panel">
            <h4 className="faq-vh-panel-heading">Version Timeline</h4>
            <div className="faq-vh-timeline">
              {versionHistory.map((ver, idx) => {
                const isCurrent = ver.version === currentVersion;
                const isSelected = activeVersion?.version === ver.version;
                return (
                  <div
                    key={ver.version || idx}
                    onClick={() => setSelectedVersion(ver)}
                    className={`faq-vh-timeline-node ${isSelected ? 'selected' : ''}`}
                  >
                    <div className="faq-vh-node-bullet">
                      <GitCommit size={14} />
                    </div>
                    <div className="faq-vh-node-card">
                      <div className="faq-vh-node-header">
                        <span className="faq-vh-version-tag">Version {ver.version}</span>
                        {isCurrent && (
                          <span className="faq-badge-published">Current Published</span>
                        )}
                      </div>
                      <p className="faq-vh-node-desc">{ver.changeDescription || 'Update'}</p>
                      <div className="faq-vh-node-meta">
                        <span>
                          <User size={12} /> {ver.contributor}
                        </span>
                        <span>
                          <Calendar size={12} /> {formatDate(ver.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Version Details / Compare */}
          <div className="faq-vh-details-panel">
            {!compareMode ? (
              <div className="faq-vh-single-detail">
                <div className="faq-vh-detail-banner">
                  <div>
                    <h4>Version {activeVersion.version} Details</h4>
                    <span className="faq-vh-contributor-info">
                      Contributed by <strong>{activeVersion.contributor}</strong> on{' '}
                      {formatDate(activeVersion.updatedAt)}
                    </span>
                  </div>
                  <span className="faq-vh-status-pill approved">
                    {activeVersion.status || 'Approved'}
                  </span>
                </div>

                <div className="faq-vh-change-box">
                  <strong>Change Summary:</strong>
                  <p>{activeVersion.changeDescription || 'No description provided.'}</p>
                </div>

                <div className="faq-vh-snapshot-box">
                  <h5>Snapshot Content</h5>
                  {itemType === 'problem' ? (
                    <div className="faq-vh-fields">
                      <div className="faq-vh-field-row">
                        <label>Title</label>
                        <div>{activeVersion.snapshot?.title || '—'}</div>
                      </div>
                      <div className="faq-vh-field-row">
                        <label>Technology</label>
                        <div>{activeVersion.snapshot?.technology || '—'}</div>
                      </div>
                      {activeVersion.snapshot?.errorMessage && (
                        <div className="faq-vh-field-row">
                          <label>Error Message</label>
                          <pre className="faq-vh-pre">{activeVersion.snapshot.errorMessage}</pre>
                        </div>
                      )}
                      <div className="faq-vh-field-row">
                        <label>Problem Description</label>
                        <p>{activeVersion.snapshot?.description || '—'}</p>
                      </div>
                      {activeVersion.snapshot?.rootCause && (
                        <div className="faq-vh-field-row">
                          <label>Root Cause</label>
                          <p>{activeVersion.snapshot.rootCause}</p>
                        </div>
                      )}
                      {activeVersion.snapshot?.stepsToReproduce && (
                        <div className="faq-vh-field-row">
                          <label>Steps to Reproduce</label>
                          <p>{activeVersion.snapshot.stepsToReproduce}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="faq-vh-fields">
                      <div className="faq-vh-field-row">
                        <label>Solution Summary</label>
                        <div>{activeVersion.snapshot?.title || '—'}</div>
                      </div>
                      <div className="faq-vh-field-row">
                        <label>Instructions</label>
                        <p>{activeVersion.snapshot?.instructions || '—'}</p>
                      </div>
                      {activeVersion.snapshot?.codeSnippet && (
                        <div className="faq-vh-field-row">
                          <label>Code Snippet</label>
                          <pre className="faq-vh-pre">{activeVersion.snapshot.codeSnippet}</pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Compare Mode Side-by-Side */
              <div className="faq-vh-compare-container">
                <div className="faq-vh-compare-header">
                  <h4>Side-by-Side Version Comparison</h4>
                  <div className="faq-vh-compare-selectors">
                    <span>Comparing Version <strong>{activeVersion.version}</strong> against:</span>
                    <select
                      value={compareTargetVersion?.version || ''}
                      onChange={(e) => {
                        const tgt = versionHistory.find((v) => v.version === e.target.value);
                        setCompareTargetVersion(tgt);
                      }}
                      className="faq-vh-select"
                    >
                      {versionHistory
                        .filter((v) => v.version !== activeVersion.version)
                        .map((v) => (
                          <option key={v.version} value={v.version}>
                            Version {v.version} ({v.contributor})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="faq-vh-compare-grid">
                  <div className="faq-vh-compare-col">
                    <div className="faq-vh-col-header">
                      <span>Baseline: Version {compareTargetVersion?.version || 'Previous'}</span>
                    </div>
                    <div className="faq-vh-compare-body">
                      {itemType === 'problem' ? (
                        <>
                          <h6>Title</h6>
                          <p>{compareTargetVersion?.snapshot?.title || '—'}</p>
                          <h6>Description</h6>
                          <p>{compareTargetVersion?.snapshot?.description || '—'}</p>
                          <h6>Root Cause</h6>
                          <p>{compareTargetVersion?.snapshot?.rootCause || '—'}</p>
                        </>
                      ) : (
                        <>
                          <h6>Instructions</h6>
                          <p>{compareTargetVersion?.snapshot?.instructions || '—'}</p>
                          <h6>Code Snippet</h6>
                          <pre className="faq-vh-pre">{compareTargetVersion?.snapshot?.codeSnippet || '—'}</pre>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="faq-vh-compare-col highlight-update">
                    <div className="faq-vh-col-header">
                      <span>Updated: Version {activeVersion.version}</span>
                    </div>
                    <div className="faq-vh-compare-body">
                      {itemType === 'problem' ? (
                        <>
                          <h6>Title</h6>
                          <p className="faq-text-diff">{activeVersion.snapshot?.title || '—'}</p>
                          <h6>Description</h6>
                          <p className="faq-text-diff">{activeVersion.snapshot?.description || '—'}</p>
                          <h6>Root Cause</h6>
                          <p className="faq-text-diff">{activeVersion.snapshot?.rootCause || '—'}</p>
                        </>
                      ) : (
                        <>
                          <h6>Instructions</h6>
                          <p className="faq-text-diff">{activeVersion.snapshot?.instructions || '—'}</p>
                          <h6>Code Snippet</h6>
                          <pre className="faq-vh-pre faq-code-diff">{activeVersion.snapshot?.codeSnippet || '—'}</pre>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="faq-modal-footer">
          <button type="button" onClick={onClose} className="btn btn-outline btn-sm">
            Close History
          </button>
        </div>
      </div>
    </div>
  );
}
