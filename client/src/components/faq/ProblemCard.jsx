import React from 'react';
import { Link } from 'react-router-dom';
import {
  Code,
  FolderGit2,
  User,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  FileQuestion,
} from 'lucide-react';
import '../../styles/FAQCommon.css';

export function ProblemCard({ problem }) {
  const solutionsCount = problem.solutions ? problem.solutions.length : 0;
  const hasVerified = (problem.solutions || []).some(
    (s) => s.status === 'Verified Solution'
  );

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

  const renderStatusBadge = () => {
    if (problem.status === 'Pending Review') {
      return (
        <span className="faq-badge-status status-pending">
          <Clock size={12} />
          <span>Pending Review</span>
        </span>
      );
    }
    if (problem.status === 'Rejected') {
      return (
        <span className="faq-badge-status status-rejected">
          <AlertCircle size={12} />
          <span>Rejected</span>
        </span>
      );
    }
    if (hasVerified) {
      return (
        <span className="faq-badge-status status-verified">
          <ShieldCheck size={12} />
          <span>Verified Solution</span>
        </span>
      );
    }
    if (solutionsCount === 0) {
      return (
        <span className="faq-badge-status status-unsolved">
          <FileQuestion size={12} />
          <span>Unsolved Problem</span>
        </span>
      );
    }
    return (
      <span className="faq-badge-status status-published">
        <CheckCircle2 size={12} />
        <span>Published</span>
      </span>
    );
  };

  return (
    <div className="faq-problem-card">
      <div className="faq-card-top-row">
        <div className="faq-tags-group">
          <span className="faq-tech-badge">
            <Code size={13} />
            <span>{problem.technology}</span>
          </span>
          <span className="faq-project-badge">
            <FolderGit2 size={13} />
            <span>{problem.projectName}</span>
          </span>
          {problem.moduleName && (
            <span className="faq-module-badge">{problem.moduleName}</span>
          )}
        </div>
        <div className="faq-status-group">
          <span className="faq-version-chip">v{problem.currentVersion || '1.1'}</span>
          {renderStatusBadge()}
        </div>
      </div>

      <div className="faq-card-body">
        <Link to={`/faq/${problem.id}`} className="faq-card-title-link">
          <h3 className="faq-card-title">{problem.title}</h3>
        </Link>
        <p className="faq-card-description">
          {problem.description && problem.description.length > 150
            ? `${problem.description.slice(0, 150)}...`
            : problem.description}
        </p>

        {problem.errorMessage && (
          <div className="faq-card-error-preview">
            <code>{problem.errorMessage.split('\n')[0].slice(0, 90)}</code>
          </div>
        )}
      </div>

      <div className="faq-card-footer">
        <div className="faq-card-meta">
          <span className="faq-meta-item">
            <User size={13} />
            <span>{problem.contributor?.name || 'Employee'}</span>
          </span>
          <span className="faq-meta-dot">•</span>
          <span className="faq-meta-item">
            <Calendar size={13} />
            <span>{formatDate(problem.createdAt)}</span>
          </span>
          <span className="faq-meta-dot">•</span>
          <span className="faq-solutions-count">
            <strong>{solutionsCount}</strong> {solutionsCount === 1 ? 'Solution' : 'Solutions'}
          </span>
        </div>

        <Link to={`/faq/${problem.id}`} className="faq-card-cta">
          <span>View Solution</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

