import React from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { useFAQ } from '../../context/FAQContext';

export function FeedbackButtons({ problemId, solution }) {
  const { voteHelpful, currentEmployee } = useFAQ();

  const userVote = solution.userVotes?.[currentEmployee.id];

  const handleHelpfulClick = (e) => {
    e.stopPropagation();
    voteHelpful(problemId, solution.id, 'helpful');
  };

  const handleNotHelpfulClick = (e) => {
    e.stopPropagation();
    voteHelpful(problemId, solution.id, 'notHelpful');
  };

  return (
    <div className="faq-feedback-controls">
      <span className="faq-feedback-label">Was this solution helpful?</span>

      <div className="faq-feedback-buttons-group">
        <button
          type="button"
          onClick={handleHelpfulClick}
          className={`faq-feedback-btn ${userVote === 'helpful' ? 'active-helpful' : ''}`}
          title="Mark as helpful"
        >
          <ThumbsUp size={15} />
          <span>Helpful ({solution.helpfulCount || 0})</span>
        </button>

        <button
          type="button"
          onClick={handleNotHelpfulClick}
          className={`faq-feedback-btn ${userVote === 'notHelpful' ? 'active-not-helpful' : ''}`}
          title="Mark as not helpful"
        >
          <ThumbsDown size={15} />
          <span>Not Helpful ({solution.notHelpfulCount || 0})</span>
        </button>
      </div>

      {userVote && (
        <span className="faq-feedback-voted-notice">
          (You voted {userVote === 'helpful' ? 'Helpful' : 'Not Helpful'} — click again to remove)
        </span>
      )}
    </div>
  );
}

