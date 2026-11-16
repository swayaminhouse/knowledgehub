import React, { useState } from 'react';
import { Check, X, MessageSquare, Eye } from 'lucide-react';

export function ReviewActions({
  itemType,
  itemId,
  updateId,
  onApprove,
  onReject,
  onPreview,
}) {
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const handleConfirmReject = () => {
    onReject(itemType, itemId, updateId, rejectionReason);
    setShowRejectModal(false);
    setRejectionReason('');
  };

  return (
    <div className="faq-review-actions-wrap">
      {onPreview && (
        <button
          type="button"
          onClick={() => onPreview()}
          className="btn btn-outline btn-xs"
          title="Preview proposal"
        >
          <Eye size={13} />
          <span>Preview</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => onApprove(itemType, itemId, updateId)}
        className="btn btn-primary btn-xs faq-btn-approve"
        title="Approve and promote to published version"
      >
        <Check size={13} />
        <span>Approve</span>
      </button>

      <button
        type="button"
        onClick={() => setShowRejectModal(true)}
        className="btn btn-danger btn-xs faq-btn-reject"
        title="Reject proposal with feedback"
      >
        <X size={13} />
        <span>Reject</span>
      </button>

      {/* Reject Reason Modal */}
      {showRejectModal && (
        <div className="faq-modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div
            className="faq-modal-container faq-reject-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="faq-modal-header">
              <div className="faq-modal-title-wrap">
                <MessageSquare size={18} className="text-danger" />
                <h4>Reject Submission / Update</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="faq-modal-close-btn"
              >
                <X size={16} />
              </button>
            </div>

            <div className="faq-modal-body">
              <p>
                Please provide feedback for the author detailing why this submission or update
                was rejected and how it can be improved.
              </p>
              <textarea
                rows={4}
                placeholder="Specify missing steps, verification failure, or formatting fixes required..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="faq-form-textarea"
                autoFocus
              />
            </div>

            <div className="faq-modal-footer">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="btn btn-outline btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectionReason.trim()}
                onClick={handleConfirmReject}
                className="btn btn-danger btn-sm"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

