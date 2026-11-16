import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AlertTriangle, CheckCircle, ExternalLink, PlusCircle } from 'lucide-react';

export function DuplicateResults({
  exactMatch,
  similarMatches = [],
  onAddAlternativeToExisting,
  titleOrErrorProvided,
}) {
  if (!titleOrErrorProvided) {
    return null;
  }

  // Outcome 1: Exact Duplicate Found
  if (exactMatch) {
    return (
      <div className="faq-duplicate-banner faq-duplicate-exact" role="alert">
        <div className="faq-duplicate-banner-top">
          <AlertCircle size={22} className="faq-duplicate-icon-exact" />
          <div className="faq-duplicate-header-text">
            <h4>Exact Duplicate Problem Detected</h4>
            <p>
              A technical problem with the identical title or exact error message already exists in the KnowledgeHub library.
              Creating a second identical problem record is prohibited to maintain library integrity.
            </p>
          </div>
        </div>

        <div className="faq-duplicate-item-card">
          <div className="faq-dup-title-row">
            <span className="faq-dup-tech-badge">{exactMatch.technology}</span>
            <span className="faq-dup-title">{exactMatch.title}</span>
          </div>
          <div className="faq-dup-meta-row">
            <span>Project: <strong>{exactMatch.projectName}</strong></span>
            <span>•</span>
            <span>Contributor: <strong>{exactMatch.contributor?.name || 'Employee'}</strong></span>
            <span>•</span>
            <span>Solutions: <strong>{exactMatch.solutions?.length || 0} available</strong></span>
          </div>

          <div className="faq-dup-actions">
            <Link
              to={`/faq/${exactMatch.id}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm"
            >
              <ExternalLink size={14} />
              <span>Open Existing Problem</span>
            </Link>

            {onAddAlternativeToExisting && (
              <button
                type="button"
                onClick={() => onAddAlternativeToExisting(exactMatch)}
                className="btn btn-primary btn-sm"
              >
                <PlusCircle size={14} />
                <span>Contribute Alternative Solution to this Problem</span>
              </button>
            )}
          </div>
        </div>

        <div className="faq-duplicate-blocked-notice">
          Submission of this new problem is disabled because an exact match exists. Please update or add an alternative solution to the existing record instead.
        </div>
      </div>
    );
  }

  // Outcome 2: Potentially Similar Problems Found
  if (similarMatches.length > 0) {
    return (
      <div className="faq-duplicate-banner faq-duplicate-similar" role="alert">
        <div className="faq-duplicate-banner-top">
          <AlertTriangle size={20} className="faq-duplicate-icon-similar" />
          <div className="faq-duplicate-header-text">
            <h4>Potential Similar Problems Found ({similarMatches.length})</h4>
            <p>
              This problem may already exist in the knowledge library. Please review the matching problems before submitting.
              If your root cause or environment is distinct, you may still proceed.
            </p>
          </div>
        </div>

        <div className="faq-similar-list">
          {similarMatches.map((prob) => (
            <div key={prob.id} className="faq-similar-item">
              <div className="faq-similar-info">
                <div className="faq-similar-title-row">
                  <span className="faq-tech-pill-sm">{prob.technology}</span>
                  <span className="faq-similar-title">{prob.title}</span>
                </div>
                <div className="faq-similar-meta">
                  <span>Project: {prob.projectName}</span>
                  <span>•</span>
                  <span>{prob.solutions?.length || 0} solution(s)</span>
                  <span>•</span>
                  <span>Added by {prob.contributor?.name}</span>
                </div>
              </div>

              <div className="faq-similar-actions">
                <Link
                  to={`/faq/${prob.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-xs"
                >
                  <ExternalLink size={13} />
                  <span>Inspect</span>
                </Link>
                {onAddAlternativeToExisting && (
                  <button
                    type="button"
                    onClick={() => onAddAlternativeToExisting(prob)}
                    className="btn btn-secondary btn-xs"
                  >
                    <span>Add Solution Here</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Outcome 3: No matching problem found
  return (
    <div className="faq-duplicate-banner faq-duplicate-clean">
      <div className="faq-duplicate-banner-top">
        <CheckCircle size={18} className="faq-duplicate-icon-clean" />
        <div className="faq-duplicate-header-text">
          <h5>No duplicate technical problems detected</h5>
          <p>
            No matching titles or error signatures found in the knowledge library. Ready for submission.
          </p>
        </div>
      </div>
    </div>
  );
}

