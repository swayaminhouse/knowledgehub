import React, { useState } from 'react';
import {
  ShieldCheck,
  Clock,
  AlertCircle,
  Copy,
  Check,
  FileCode,
  User,
  Calendar,
  History,
  Edit3,
  Paperclip,
} from 'lucide-react';
import { FeedbackButtons } from './FeedbackButtons';
import '../../styles/FAQCommon.css';

export function SolutionCard({
  problemId,
  solution,
  solutionIndex = 1,
  onSuggestSolutionUpdate,
  onViewSolutionHistory,
}) {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopy = () => {
    if (!solution.codeSnippet) return;
    navigator.clipboard.writeText(solution.codeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const instructionSteps = (solution.instructions || '')
    .split('\n')
    .map((line) => line.trim().replace(/^[-•*]\s+/, ''))
    .filter((line) => line.length > 0);

  const renderVerificationBadge = () => {
    const status = solution.status || 'Verified Solution';
    if (status === 'Verified Solution') {
      return (
        <span className="faq-badge-status status-verified">
          <ShieldCheck size={13} />
          <span>Verified Solution</span>
        </span>
      );
    }
    if (status === 'Pending Review') {
      return (
        <span className="faq-badge-status status-pending">
          <Clock size={13} />
          <span>Under Review</span>
        </span>
      );
    }
    if (status === 'Not Working' || status === 'Outdated') {
      return (
        <span className="faq-badge-status status-rejected">
          <AlertCircle size={13} />
          <span>{status}</span>
        </span>
      );
    }
    return (
      <span className="faq-badge-status status-published">
        <span>{status}</span>
      </span>
    );
  };

  return (
    <div className="faq-solution-card">
      <div className="faq-solution-header">
        <div className="faq-solution-heading-wrap">
          <span className="faq-solution-number-tag">Solution #{solutionIndex}</span>
          <h4 className="faq-solution-title">{solution.title || 'Recommended Solution'}</h4>
        </div>
        <div className="faq-solution-badges">
          <span className="faq-version-chip">v{solution.currentVersion || '1.1'}</span>
          {renderVerificationBadge()}
        </div>
      </div>

      <div className="faq-solution-contributor-row">
        <span className="faq-sol-meta-item">
          <User size={13} />
          <span>Contributed by <strong>{solution.contributor?.name || 'Employee'}</strong></span>
        </span>
        <span className="faq-meta-dot">•</span>
        <span className="faq-sol-meta-item">
          <Calendar size={13} />
          <span>{formatDate(solution.createdAt)}</span>
        </span>
      </div>

      {/* Instructions */}
      <div className="faq-solution-instructions">
        <h5>Solution Instructions:</h5>
        {instructionSteps.length > 0 ? (
          <ul className="faq-instructions-list">
            {instructionSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        ) : (
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            No step-by-step instructions provided.
          </p>
        )}
      </div>

      {/* Code Snippet with Copy */}
      {solution.codeSnippet && (
        <div className="faq-solution-code-block">
          <div className="faq-code-header">
            <span className="faq-code-label">
              <FileCode size={14} />
              <span>Implementation Code Snippet</span>
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="faq-copy-btn"
              title="Copy code snippet to clipboard"
            >
              {copiedCode ? (
                <>
                  <Check size={13} className="text-success" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
          <pre className="faq-code-pre">
            <code>{solution.codeSnippet}</code>
          </pre>
        </div>
      )}

      {/* Attachments if any */}
      {solution.attachments && solution.attachments.length > 0 && (
        <div className="faq-solution-attachments">
          <span className="faq-attachments-label">
            <Paperclip size={13} /> Attachments:
          </span>
          <div className="faq-attachments-list">
            {solution.attachments.map((att, idx) => (
              <span key={idx} className="faq-attachment-pill">
                {att.name || `Attachment-${idx + 1}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Footer: Feedback & Actions */}
      <div className="faq-solution-footer">
        <FeedbackButtons problemId={problemId} solution={solution} />

        <div className="faq-solution-actions">
          <button
            type="button"
            onClick={() => onSuggestSolutionUpdate && onSuggestSolutionUpdate(solution)}
            className="btn btn-outline btn-xs"
          >
            <Edit3 size={13} />
            <span>Suggest Solution Update</span>
          </button>
          <button
            type="button"
            onClick={() => onViewSolutionHistory && onViewSolutionHistory(solution)}
            className="btn btn-outline btn-xs"
          >
            <History size={13} />
            <span>Solution Version History</span>
          </button>
        </div>
      </div>
    </div>
  );
}

