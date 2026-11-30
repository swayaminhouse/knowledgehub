import React, { useState } from 'react';
import { MessageSquare, CornerDownRight, Send } from 'lucide-react';
import { useFAQ } from '../../context/FAQContext';

export function CommentSection({ problemId, comments = [] }) {
  const { addComment, addReply, currentEmployee } = useFAQ();
  const [newCommentText, setNewCommentText] = useState('');
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const handlePostComment = (e) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;
    addComment(problemId, newCommentText.trim());
    setNewCommentText('');
  };

  const handlePostReply = (commentId) => {
    if (!replyText.trim()) return;
    addReply(problemId, commentId, replyText.trim());
    setReplyText('');
    setReplyingToId(null);
  };

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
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
    <div className="faq-comments-container">
      <div className="faq-comments-header">
        <div className="faq-comments-title">
          <MessageSquare size={18} />
          <h3>Technical Discussion &amp; Feedback ({comments.length})</h3>
        </div>
        <p className="faq-comments-subtitle">
          Collaborate with colleagues, share additional reproduction context, or ask clarifying questions.
        </p>
      </div>

      {/* New Comment Box */}
      <form onSubmit={handlePostComment} className="faq-new-comment-form">
        <div className="faq-comment-input-wrap">
          <div className="faq-comment-user-chip">
            Posting as <strong>{currentEmployee.name}</strong>
          </div>
          <textarea
            rows={3}
            placeholder="Share feedback, environmental notes, or troubleshooting tips..."
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            className="faq-comment-textarea"
          />
        </div>
        <div className="faq-comment-submit-row">
          <button
            type="submit"
            disabled={!newCommentText.trim()}
            className="btn btn-primary btn-sm"
          >
            <Send size={14} />
            <span>Post Comment</span>
          </button>
        </div>
      </form>

      {/* Existing Comments List */}
      <div className="faq-comments-list">
        {comments.length === 0 ? (
          <div className="faq-comments-empty">
            <MessageSquare size={24} className="text-muted" />
            <p>No comments or discussion yet. Be the first to start the technical discussion!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="faq-comment-card">
              <div className="faq-comment-top">
                <div className="faq-comment-author-badge">
                  <span className="faq-comment-author-avatar">
                    {comment.author ? comment.author.slice(0, 2).toUpperCase() : 'CO'}
                  </span>
                  <div>
                    <span className="faq-comment-author-name">{comment.author}</span>
                    <span className="faq-comment-date">{formatDate(comment.createdAt)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReplyingToId(replyingToId === comment.id ? null : comment.id);
                    setReplyText('');
                  }}
                  className="faq-reply-toggle-btn"
                >
                  <CornerDownRight size={13} />
                  <span>Reply</span>
                </button>
              </div>

              <div className="faq-comment-body">
                <p>{comment.content}</p>
              </div>

              {/* Replies List */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="faq-replies-list">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="faq-reply-item">
                      <div className="faq-reply-header">
                        <CornerDownRight size={12} className="text-muted" />
                        <span className="faq-reply-author">{reply.author}</span>
                        <span className="faq-comment-date">{formatDate(reply.createdAt)}</span>
                      </div>
                      <p className="faq-reply-text">{reply.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply Input Form */}
              {replyingToId === comment.id && (
                <div className="faq-reply-input-box">
                  <input
                    type="text"
                    placeholder={`Reply to ${comment.author}...`}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handlePostReply(comment.id);
                      }
                    }}
                    className="faq-reply-input"
                    autoFocus
                  />
                  <button
                    type="button"
                    disabled={!replyText.trim()}
                    onClick={() => handlePostReply(comment.id)}
                    className="btn btn-primary btn-xs"
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyingToId(null)}
                    className="btn btn-outline btn-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

