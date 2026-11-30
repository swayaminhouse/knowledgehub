
import api from './api';

const faqService = {
  // Dashboard overview
  getOverview: async () => {
    const response = await api.get('/faq/overview');
    return response.data;
  },

  // Get published problems
  getProblems: async (params = {}) => {
    const response = await api.get('/faq/problems', { params });
    return response.data;
  },

  // Check similar problems
  checkSimilarProblems: async (data) => {
    const response = await api.post('/faq/check-similar', {
      title: data.title,
      error_message: data.errorMessage || '',
      problem_description: data.description || '',
    });
    return response.data;
  },

  // Create problem with optional initial solution
  createProblem: async (data) => {
    const payload = {
      title: data.title,
      technology: data.technology,
      project_name: data.projectName,
      module_name: data.moduleName || null,
      error_message: data.errorMessage || null,
      problem_description: data.description,
      steps_to_reproduce: data.stepsToReproduce || null,
      root_cause: data.rootCause || null,
    };

    if (data.hasSolution) {
      payload.solution = {
        title: data.solutionTitle || 'Primary Recommended Solution',
        description: data.solutionDescription || '',
        instructions: data.solutionInstructions,
        code_snippet: data.codeSnippet || '',
      };
    }

    const response = await api.post('/faq/problems', payload);
    return response.data;
  },

  // Add alternative solution
  createSolution: async (problemId, data) => {
    const response = await api.post(
      `/faq/problems/${problemId}/solutions`,
      {
        title: data.title,
        description: data.description || '',
        instructions: data.instructions,
        code_snippet: data.codeSnippet || '',
      }
    );
    return response.data;
  },

  // Vote on a solution
  voteSolution: async (solutionId, voteType) => {
    const response = await api.post(
      `/faq/solutions/${solutionId}/vote`,
      { vote_type: voteType }
    );
    return response.data;
  },

  // Add comment or reply
  addComment: async (problemId, content, parentId = null) => {
    const response = await api.post(
      `/faq/problems/${problemId}/comments`,
      { content, parent_id: parentId }
    );
    return response.data;
  },

  // Get comments
  getComments: async (problemId) => {
    const response = await api.get(
      `/faq/problems/${problemId}/comments`
    );
    return response.data;
  },

  // Suggest an update
  suggestUpdate: async (problemId, data) => {
    const response = await api.post(
      `/faq/problems/${problemId}/suggest-update`,
      data
    );
    return response.data;
  },

  // Get pending reviews (admin)
  getPendingReviews: async () => {
    const response = await api.get('/faq/admin/pending-reviews');
    return response.data;
  },

  // Review problem
  reviewProblem: async (problemId, decision, feedback = '') => {
    const response = await api.patch(
      `/faq/admin/problems/${problemId}/review`,
      { decision, reviewer_feedback: feedback }
    );
    return response.data;
  },

  // Review solution
  reviewSolution: async (solutionId, decision, feedback = '') => {
    const response = await api.patch(
      `/faq/admin/solutions/${solutionId}/review`,
      { decision, reviewer_feedback: feedback }
    );
    return response.data;
  },

  // Review suggested update
  reviewSuggestedUpdate: async (updateId, decision, feedback = '') => {
    const response = await api.patch(
      `/faq/admin/updates/${updateId}/review`,
      { decision, reviewer_feedback: feedback }
    );
    return response.data;
  },

  // Get problem details
  getProblemDetails: async (problemId) => {
    const response = await api.get(`/faq/problems/${problemId}`);
    return response.data;
  },

  // Get problem version history
  getProblemVersions: async (problemId) => {
    const response = await api.get(
      `/faq/problems/${problemId}/versions`
    );
    return response.data;
  },

  // Get solution version history
  getSolutionVersions: async (solutionId) => {
    const response = await api.get(
      `/faq/solutions/${solutionId}/versions`
    );
    return response.data;
  },

  // Get current user's contributions
  getMyContributions: async () => {
    const response = await api.get('/faq/my-contributions');
    return response.data;
  },
};

export default faqService;
