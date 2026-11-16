
const { z } = require('zod');

// UUID validation
const uuidSchema = z.string().uuid();

// Create Problem
const createProblemSchema = z.object({
    title: z.string().trim().min(1).max(300),
    technology: z.string().trim().min(1).max(100),
    project_name: z.string().trim().min(1).max(150),
    module_name: z.string().trim().max(150).optional().nullable(),
    error_message: z.string().optional().nullable(),
    problem_description: z.string().trim().min(1),
    steps_to_reproduce: z.string().optional().nullable(),
    root_cause: z.string().optional().nullable(),

    solution: z.object({
        title: z.string().trim().min(1).max(300),
        description: z.string().optional().nullable(),
        instructions: z.string().trim().min(1),
        code_snippet: z.string().optional().nullable(),
        code_language: z.string().optional()
    }).optional()
});

// Duplicate Check
const duplicateCheckSchema = z.object({
    title: z.string().trim().min(1),
    error_message: z.string().optional().nullable(),
    problem_description: z.string().optional().nullable(),
    error_fingerprint: z.string().optional().nullable()
});

// Add Alternative Solution
const createSolutionSchema = z.object({
    title: z.string().trim().min(1).max(300),
    description: z.string().optional().nullable(),
    instructions: z.string().trim().min(1),
    code_snippet: z.string().optional().nullable(),
    code_language: z.string().optional()
});

// Vote
const voteSchema = z.object({
    vote_type: z.enum(['helpful', 'not_helpful'])
});

// Add Comment
const commentSchema = z.object({
    content: z.string().trim().min(1),
    parent_id: uuidSchema.optional().nullable()
});

// Suggested Update

const suggestedUpdateSchema = z.object({
  update_type: z.enum(['problem_update', 'solution_update']),
  solution_id: uuidSchema.optional().nullable(),

  change_summary: z.string().trim().min(1),

  proposed_title: z.string().optional().nullable(),
  proposed_description: z.string().optional().nullable(),
  proposed_instructions: z.string().optional().nullable(),
  proposed_code_snippet: z.string().optional().nullable(),
  proposed_error_message: z.string().optional().nullable(),
  proposed_steps_to_reproduce: z.string().optional().nullable(),
  proposed_root_cause: z.string().optional().nullable(),

  proposed_data: z.record(z.string(), z.any()).optional().nullable()
}).refine(
  data => data.update_type !== 'solution_update' || !!data.solution_id,
  {
    message: 'Solution ID is required for a solution update.',
    path: ['solution_id']
  }
);


// Review Decision
const reviewDecisionSchema = z.object({
    decision: z.enum(['Approved', 'Rejected']),
    reviewer_feedback: z.string().optional().nullable()
});

module.exports = {
    uuidSchema,
    createProblemSchema,
    duplicateCheckSchema,
    createSolutionSchema,
    voteSchema,
    commentSchema,
    suggestedUpdateSchema,
    reviewDecisionSchema
};
