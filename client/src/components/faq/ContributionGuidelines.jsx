import React, { useState } from 'react';
import { Info, ChevronDown, ChevronUp, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';

export function ContributionGuidelines() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="faq-guidelines-banner">
      <div
        className="faq-guidelines-header"
        onClick={() => setIsExpanded(!isExpanded)}
        role="button"
        tabIndex={0}
      >
        <div className="faq-guidelines-title">
          <Info size={19} className="faq-guidelines-icon" />
          <span>Developer FAQ Contribution Guidelines</span>
        </div>
        <button
          type="button"
          className="faq-guidelines-toggle-btn"
          aria-label={isExpanded ? 'Collapse guidelines' : 'Expand guidelines'}
        >
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {isExpanded && (
        <div className="faq-guidelines-body">
          <p className="faq-guidelines-intro">
            Please contribute only meaningful, generic and reusable technical problems and solutions
            that can benefit other employees and projects across Swayam Solutions.
          </p>

          <div className="faq-guidelines-grid">
            <div className="faq-guideline-item">
              <CheckCircle2 size={16} className="text-success" />
              <div>
                <strong>Generic &amp; High Impact:</strong> Focus on recurring bugs, architectural traps,
                framework compatibility nuances, and build pipeline anomalies.
              </div>
            </div>

            <div className="faq-guideline-item">
              <AlertTriangle size={16} className="text-warning" />
              <div>
                <strong>Avoid Trivial Issues:</strong> Avoid simple syntax typos, temporary network blips,
                or one-off environmental misconfigurations.
              </div>
            </div>

            <div className="faq-guideline-item">
              <ShieldCheck size={16} className="text-primary" />
              <div>
                <strong>Clear Root Cause &amp; Steps:</strong> Provide reproducible steps, the exact underlying
                mechanism of failure, and clean, verified resolution steps.
              </div>
            </div>

            <div className="faq-guideline-item">
              <Info size={16} className="text-info" />
              <div>
                <strong>Check Library First:</strong> Search the existing knowledge library before submitting
                a new problem to prevent duplicate records.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

