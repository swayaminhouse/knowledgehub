
const express = require('express');
const router = express.Router();

const {
  authenticate,
  requireAdmin
} = require('../middleware/authMiddleware');
const faqController = require('../controllers/faqController');
const { upload } = require('../middleware/uploadMiddleware');

// All FAQ routes require login
router.use(authenticate);

// Get FAQ dashboard overview
router.get('/overview', faqController.getOverview);

// Get published problems
router.get('/problems', faqController.getProblems);

// Admin: Fetch all pending reviews
router.get(
  '/admin/pending-reviews',
  requireAdmin,
  faqController.getPendingReviews
);

// Check similar problems before submission
router.post('/check-similar', faqController.checkSimilarProblems);

// Submit a new problem for review
router.post('/problems', faqController.createProblem);

// Add an alternative solution to a published problem
router.post(
  '/problems/:problemId/solutions',
  faqController.createSolution
);

// Vote on a published solution
router.post(
  '/solutions/:solutionId/vote',
  faqController.voteSolution
);

// Add a comment or reply to a problem
router.post(
  '/problems/:problemId/comments',
  faqController.addComment
);

// Fetch comments and replies for a problem
router.get(
  '/problems/:problemId/comments',
  faqController.getComments
);

// Submit a suggested problem or solution update
router.post(
  '/problems/:problemId/suggest-update',
  faqController.suggestUpdate
);

// Upload attachment to a published problem
router.post(
  '/problems/:problemId/attachments',
  upload.single('file'),
  faqController.uploadFAQAttachment
);

// Upload attachment to a published solution
router.post(
  '/attachments/solution',
  upload.single('file'),
  faqController.uploadFAQAttachment
);
// Admin: Approve or reject a problem
router.patch(
  '/admin/problems/:problemId/review',
  requireAdmin,
  faqController.reviewProblem
);

// Admin: Approve or reject a solution
router.patch(
  '/admin/solutions/:solutionId/review',
  requireAdmin,
  faqController.reviewSolution
);

// Admin: Approve or reject a suggested update
router.patch(
  '/admin/updates/:updateId/review',
  requireAdmin,
  faqController.reviewSuggestedUpdate
);

// Get complete problem details and published solutions
router.get(
  '/problems/:problemId',
  faqController.getProblemDetails
);

// Get version history of a problem
router.get(
  '/problems/:problemId/versions',
  faqController.getProblemVersionHistory
);

// Get version history of a solution
router.get(
  '/solutions/:solutionId/versions',
  faqController.getSolutionVersionHistory
);


// Get contributions of the logged-in employee
router.get(
  '/my-contributions',
  faqController.getMyContributions
);


// Fetch attachments belonging to a problem
router.get(
  '/problems/:problemId/attachments',
  faqController.getFAQAttachments
);

// Fetch attachments belonging to a solution
router.get(
  '/attachments/solution/:solutionId',
  (req, res, next) => {
    req.query.solution_id = req.params.solutionId;
    faqController.getFAQAttachments(req, res, next);
  }
);

// Download an FAQ attachment
router.get(
  '/attachments/:attachmentId/download',
  faqController.downloadFAQAttachment
);

module.exports = router;
