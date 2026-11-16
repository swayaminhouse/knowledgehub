import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  FileText,
  ShieldCheck,
  Edit3,
  Eye,
  Check,
} from 'lucide-react';
import { useFAQ } from '../context/FAQContext';
import { FAQNav } from '../components/faq/FAQNav';
import { ReviewActions } from '../components/faq/ReviewActions';
import '../styles/PendingReviews.css';

export function PendingReviews() {
  const { problems, approveReview, rejectReview } = useFAQ();
  const [previewModalItem, setPreviewModalItem] = useState(null);
  const [notification, setNotification] = useState('');

  // 1. New Problem Submissions awaiting review
  const pendingProblems = problems.filter((p) => p.status === 'Pending Review');

  // 2. New Solution Submissions awaiting review
  const pendingSolutions = [];
  problems.forEach((p) => {
    (p.solutions || []).forEach((s) => {
      if (s.status === 'Pending Review') {
        pendingSolutions.push({ ...s, parentProblem: p });
      }
    });
  });

  // 3. Suggested Problem Updates
  const suggestedProblemUpdates = [];
  problems.forEach((p) => {
    (p.pendingUpdates || []).forEach((u) => {
      if (u.status === 'Update Pending Review') {
        suggestedProblemUpdates.push({ ...u, parentProblem: p });
      }
    });
  });

  // 4. Suggested Solution Updates
  const suggestedSolutionUpdates = [];
  problems.forEach((p) => {
    (p.solutions || []).forEach((s) => {
      (s.pendingUpdates || []).forEach((u) => {
        if (u.status === 'Update Pending Review') {
          suggestedSolutionUpdates.push({ ...u, parentProblem: p, parentSolution: s });
        }
      });
    });
  });

  const totalPending =
    pendingProblems.length +
    pendingSolutions.length +
    suggestedProblemUpdates.length +
    suggestedSolutionUpdates.length;

  const handleApprove = (itemType, itemId, updateId) => {
    approveReview(itemType, itemId, updateId);
    setNotification('Item approved and promoted to current published version!');
    setTimeout(() => setNotification(''), 3500);
  };

  const handleReject = (itemType, itemId, updateId, reason) => {
    rejectReview(itemType, itemId, updateId, reason);
    setNotification('Item rejected and feedback sent to author.');
    setTimeout(() => setNotification(''), 3500);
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

  return (
    <div className="faq-reviews-container">
      <FAQNav />

      {/* Toast Notification */}
      {notification && (
        <div className="faq-submission-success-banner" style={{ padding: '12px 18px' }}>
          <Check size={18} className="faq-success-icon" />
          <div className="faq-success-content" style={{ margin: 0 }}>
            <p style={{ margin: 0, fontWeight: 600 }}>{notification}</p>
          </div>
        </div>
      )}

      {totalPending === 0 ? (
        <div className="faq-empty-state-box">
          <CheckSquare size={36} className="text-success" style={{ marginBottom: 14 }} />
          <h3>All Caught Up! No Pending Reviews</h3>
          <p>
            There are currently no new problems, alternative solutions, or suggested updates awaiting peer review in the KnowledgeHub.
          </p>
          <Link to="/faq/explore" className="btn btn-outline btn-sm">
            Browse Problem Library
          </Link>
        </div>
      ) : (
        <div className="faq-reviews-grid">
          {/* Section 1: New Problem Submissions */}
          {pendingProblems.length > 0 && (
            <div className="faq-review-section-card">
              <div className="faq-review-section-header">
                <div className="faq-review-section-title">
                  <FileText size={18} />
                  <h3>New Problem Submissions</h3>
                  <span className="faq-review-count-badge">{pendingProblems.length}</span>
                </div>
              </div>

              <div className="faq-review-items-list">
                {pendingProblems.map((prob) => (
                  <div key={prob.id} className="faq-review-card">
                    <div className="faq-review-main-info">
                      <div className="faq-review-title-row">
                        <span className="faq-tech-pill-sm">{prob.technology}</span>
                        <span className="faq-review-item-title">{prob.title}</span>
                      </div>
                      <div className="faq-review-meta">
                        <span>Project: {prob.projectName}</span>
                        <span>•</span>
                        <span>Contributor: {prob.contributor?.name}</span>
                        <span>•</span>
                        <span>{formatDate(prob.createdAt)}</span>
                      </div>
                    </div>

                    <ReviewActions
                      itemType="new_problem"
                      itemId={prob.id}
                      onApprove={handleApprove}
                      onReject={handleReject}
                      onPreview={() => setPreviewModalItem({ type: 'problem', data: prob })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 2: New Solution Submissions */}
          {pendingSolutions.length > 0 && (
            <div className="faq-review-section-card">
              <div className="faq-review-section-header">
                <div className="faq-review-section-title">
                  <ShieldCheck size={18} />
                  <h3>New Solution Submissions</h3>
                  <span className="faq-review-count-badge">{pendingSolutions.length}</span>
                </div>
              </div>

              <div className="faq-review-items-list">
                {pendingSolutions.map((sol) => (
                  <div key={sol.id} className="faq-review-card">
                    <div className="faq-review-main-info">
                      <div className="faq-review-title-row">
                        <span className="faq-badge-pill">Alternative Solution</span>
                        <span className="faq-review-item-title">{sol.title}</span>
                      </div>
                      <div className="faq-review-meta">
                        <span>For Problem: <em>{sol.parentProblem?.title}</em></span>
                        <span>•</span>
                        <span>By: {sol.contributor?.name}</span>
                      </div>
                    </div>

                    <ReviewActions
                      itemType="new_solution"
                      itemId={sol.id}
                      onApprove={handleApprove}
                      onReject={handleReject}
                      onPreview={() => setPreviewModalItem({ type: 'solution', data: sol })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 3: Suggested Problem Updates */}
          {suggestedProblemUpdates.length > 0 && (
            <div className="faq-review-section-card">
              <div className="faq-review-section-header">
                <div className="faq-review-section-title">
                  <Edit3 size={18} />
                  <h3>Suggested Problem Updates</h3>
                  <span className="faq-review-count-badge">{suggestedProblemUpdates.length}</span>
                </div>
              </div>

              <div className="faq-review-items-list">
                {suggestedProblemUpdates.map((upd) => (
                  <div key={upd.id} className="faq-review-card">
                    <div className="faq-review-main-info">
                      <div className="faq-review-title-row">
                        <span className="faq-version-chip">Update Proposal</span>
                        <span className="faq-review-item-title">{upd.parentProblem?.title}</span>
                      </div>
                      <div className="faq-review-meta">
                        <span>Proposed by: {upd.contributor?.name}</span>
                        <span>•</span>
                        <span>{formatDate(upd.createdAt)}</span>
                      </div>
                      <div className="faq-review-change-summary">
                        <strong>Change Notes:</strong> {upd.changeDescription}
                      </div>
                    </div>

                    <ReviewActions
                      itemType="problem_update"
                      itemId={upd.problemId}
                      updateId={upd.id}
                      onApprove={handleApprove}
                      onReject={handleReject}
                      onPreview={() => setPreviewModalItem({ type: 'problem_update', data: upd })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Suggested Solution Updates */}
          {suggestedSolutionUpdates.length > 0 && (
            <div className="faq-review-section-card">
              <div className="faq-review-section-header">
                <div className="faq-review-section-title">
                  <Edit3 size={18} />
                  <h3>Suggested Solution Updates</h3>
                  <span className="faq-review-count-badge">{suggestedSolutionUpdates.length}</span>
                </div>
              </div>

              <div className="faq-review-items-list">
                {suggestedSolutionUpdates.map((upd) => (
                  <div key={upd.id} className="faq-review-card">
                    <div className="faq-review-main-info">
                      <div className="faq-review-title-row">
                        <span className="faq-version-chip">Solution Update</span>
                        <span className="faq-review-item-title">
                          {upd.parentSolution?.title || 'Solution'}
                        </span>
                      </div>
                      <div className="faq-review-meta">
                        <span>For: <em>{upd.parentProblem?.title}</em></span>
                        <span>•</span>
                        <span>Proposed by: {upd.contributor?.name}</span>
                      </div>
                      <div className="faq-review-change-summary">
                        <strong>Change Notes:</strong> {upd.changeDescription}
                      </div>
                    </div>

                    <ReviewActions
                      itemType="solution_update"
                      itemId={upd.solutionId}
                      updateId={upd.id}
                      onApprove={handleApprove}
                      onReject={handleReject}
                      onPreview={() => setPreviewModalItem({ type: 'solution_update', data: upd })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewModalItem && (
        <div className="faq-modal-overlay" onClick={() => setPreviewModalItem(null)}>
          <div className="faq-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="faq-modal-header">
              <div className="faq-modal-title-wrap">
                <Eye size={18} className="text-primary" />
                <h4>Review Proposal Preview</h4>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalItem(null)}
                className="faq-modal-close-btn"
              >
                &times;
              </button>
            </div>
            <div className="faq-modal-body">
              {previewModalItem.type === 'problem' && (
                <div>
                  <h5>{previewModalItem.data.title}</h5>
                  <p><strong>Description:</strong> {previewModalItem.data.description}</p>
                  {previewModalItem.data.errorMessage && (
                    <pre className="faq-vh-pre">{previewModalItem.data.errorMessage}</pre>
                  )}
                </div>
              )}
              {previewModalItem.type === 'problem_update' && (
                <div>
                  <h5>Proposed Problem Update</h5>
                  <p><strong>Reason:</strong> {previewModalItem.data.changeDescription}</p>
                  <p><strong>Proposed Title:</strong> {previewModalItem.data.proposedData?.title}</p>
                  <p><strong>Proposed Description:</strong> {previewModalItem.data.proposedData?.description}</p>
                </div>
              )}
              {previewModalItem.type === 'solution_update' && (
                <div>
                  <h5>Proposed Solution Update</h5>
                  <p><strong>Reason:</strong> {previewModalItem.data.changeDescription}</p>
                  <p><strong>Proposed Instructions:</strong> {previewModalItem.data.proposedData?.instructions}</p>
                  {previewModalItem.data.proposedData?.codeSnippet && (
                    <pre className="faq-vh-pre">{previewModalItem.data.proposedData?.codeSnippet}</pre>
                  )}
                </div>
              )}
            </div>
            <div className="faq-modal-footer">
              <button
                type="button"
                onClick={() => setPreviewModalItem(null)}
                className="btn btn-primary btn-sm"
              >
                Done Previewing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
