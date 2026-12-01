
const db = require('../config/db');
const {
    createProblemSchema,
    suggestedUpdateSchema
} = require('../validators/faqValidator');
const { upload } = require('../middleware/uploadMiddleware');
const { storageService } = require('../services/storageService');


// GET FAQ Overview

async function getOverview(req, res, next) {
    try {
        const [
            problems,
            solutions,
            contributors,
            pending
        ] = await Promise.all([
            // Total published problems
            db.query(`
        SELECT COUNT(*)::int AS total
        FROM faq_problems
        WHERE status = 'Published'
      `),

            // Total published solutions
            db.query(`
        SELECT COUNT(*)::int AS total
        FROM faq_solutions
        WHERE status = 'Published'
      `),

            // Contributors across all FAQ activities
            db.query(`
        SELECT COUNT(DISTINCT contributor_id)::int AS total
        FROM (
          SELECT user_id AS contributor_id
          FROM faq_problems

          UNION

          SELECT user_id AS contributor_id
          FROM faq_solutions

          UNION

          SELECT contributor_id
          FROM faq_suggested_updates
        ) AS faq_contributors
      `),

            // Total pending reviews
            db.query(`
        SELECT
          (SELECT COUNT(*) FROM faq_problems
           WHERE status = 'Pending Review')
          +
          (SELECT COUNT(*) FROM faq_solutions
           WHERE status = 'Pending Review')
          +
          (SELECT COUNT(*) FROM faq_suggested_updates
           WHERE status = 'Update Pending Review')
          AS total
      `)
        ]);

        return res.status(200).json({
            success: true,
            message: 'FAQ overview fetched successfully.',
            data: {
                totalProblems: problems.rows[0].total,
                totalSolutions: solutions.rows[0].total,
                activeContributors: contributors.rows[0].total,
                pendingReviews: Number(pending.rows[0].total)
            }
        });

    } catch (error) {
        next(error);
    }
}


// GET Published Problems

async function getProblems(req, res, next) {
    try {
        const {
            search = '',
            technology = '',
            project = '',
            page = 1,
            limit = 10
        } = req.query;

        const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
        const limitNumber = Math.min(
            Math.max(parseInt(limit, 10) || 10, 1),
            50
        );

        const offset = (pageNumber - 1) * limitNumber;

        const conditions = [`p.status = 'Published'`];
        const values = [];

        if (search.trim()) {
            values.push(`%${search.trim()}%`);
            const searchIndex = values.length;

            values.push(search.trim());
            const fullTextIndex = values.length;

            conditions.push(`
        (
          p.title ILIKE $${searchIndex}
          OR COALESCE(p.error_message, '') ILIKE $${searchIndex}
          OR p.problem_description ILIKE $${searchIndex}
          OR to_tsvector(
               'english',
               p.title || ' ' ||
               COALESCE(p.error_message, '') || ' ' ||
               p.problem_description
             ) @@ plainto_tsquery('english', $${fullTextIndex})
        )
      `);
        }

        if (technology.trim()) {
            values.push(technology.trim());
            conditions.push(`p.technology ILIKE $${values.length}`);
        }

        if (project.trim()) {
            values.push(project.trim());
            conditions.push(`p.project_name ILIKE $${values.length}`);
        }

        const whereClause = conditions.join(' AND ');

        const problemsResult = await db.query(
            `SELECT
        p.id,
        p.title,
        p.technology,
        p.project_name,
        p.module_name,
        p.error_message,
        p.problem_description,
        p.current_version,
        p.views_count,
        p.created_at,
        u.name AS contributor_name,
        COALESCE(
          json_agg(
            json_build_object(
              'id', s.id,
              'title', s.title,
              'description', s.description,
              'instructions', s.instructions,
              'code_snippet', s.code_snippet,
              'code_language', s.code_language,
              'status', s.status,
              'verification_status', s.verification_status,
              'current_version', s.current_version,
              'helpful_count', s.helpful_count,
              'not_helpful_count', s.not_helpful_count,
              'created_at', s.created_at
            )
          ) FILTER (WHERE s.id IS NOT NULL),
          '[]'::json
        ) AS solutions
       FROM faq_problems p
       LEFT JOIN users u ON u.id = p.user_id
       LEFT JOIN faq_solutions s ON s.problem_id = p.id AND s.status = 'Published'
       WHERE ${whereClause}
       GROUP BY p.id, u.name
       ORDER BY p.created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
            [...values, limitNumber, offset]
        );

        const countResult = await db.query(
            `SELECT COUNT(DISTINCT p.id)::int AS total
       FROM faq_problems p
       WHERE ${whereClause}`,
            values
        );

        const total = countResult.rows[0].total;

        return res.status(200).json({
            success: true,
            message: 'Published problems fetched successfully.',
            data: {
                problems: problemsResult.rows,
                pagination: {
                    total,
                    page: pageNumber,
                    limit: limitNumber,
                    totalPages: Math.ceil(total / limitNumber)
                }
            }
        });

    } catch (error) {
        next(error);
    }
}

// CHECK SIMILAR PROBLEMS

async function checkSimilarProblems(req, res, next) {
  try {
    const {
      title = '',
      error_message = '',
      problem_description = '',
      technology = '',
      project_name = ''
    } = req.body || {};

    const cleanTitle = String(title).trim();
    const cleanError = String(error_message).trim();
    const cleanDescription = String(problem_description).trim();
    const cleanTechnology = String(technology).trim();
    const cleanProject = String(project_name).trim();

    const searchText = [
      cleanTitle,
      cleanError,
      cleanDescription
    ].filter(Boolean).join(' ').trim();

    if (!searchText) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a title, error message, or problem description.'
      });
    }

    const result = await db.query(
      `SELECT
        id,
        title,
        technology,
        project_name,
        error_message,
        problem_description,
        current_version,
        CASE
          WHEN LOWER(title) = LOWER($1) THEN 'Exact title match'
          WHEN COALESCE(p.error_message, '') ILIKE $2 THEN 'Similar error message'
          WHEN problem_description ILIKE $2 THEN 'Similar description'
          ELSE 'Related keywords'
        END AS match_reason
      FROM faq_problems p
      WHERE p.status = 'Published'
        AND (
          title ILIKE $2
          OR COALESCE(p.error_message, '') ILIKE $2
          OR problem_description ILIKE $2
          OR to_tsvector(
            'english',
            title || ' ' ||
            COALESCE(p.error_message, '') || ' ' ||
            problem_description
          ) @@ plainto_tsquery('english', $3)
        )
        AND ($4 = '' OR technology ILIKE $4)
        AND ($5 = '' OR project_name ILIKE $5)
      ORDER BY
        CASE WHEN LOWER(title) = LOWER($1) THEN 0 ELSE 1 END,
        created_at DESC
      LIMIT 10`,
      [
        cleanTitle,
        `%${searchText}%`,
        searchText,
        cleanTechnology,
        cleanProject
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Similar problems checked successfully.',
      data: {
        similarProblems: result.rows,
        canSubmit: true
      }
    });

  } catch (error) {
    next(error);
  }
}


// CREATE NEW PROBLEM

// CREATE NEW PROBLEM

async function createProblem(req, res, next) {
    let client;

    try {
        const data = createProblemSchema.parse(req.body);

        client = await db.connect();
        await client.query('BEGIN');

        const version = '1.1';

        // Create problem directly as Published
        const problemResult = await client.query(
            `INSERT INTO faq_problems (
                user_id, title, technology, project_name,
                module_name, error_message, problem_description,
                steps_to_reproduce, root_cause, status, current_version
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Published',$10)
            RETURNING *`,
            [
                req.user.id,
                data.title,
                data.technology,
                data.project_name,
                data.module_name || null,
                data.error_message || null,
                data.problem_description,
                data.steps_to_reproduce || null,
                data.root_cause || null,
                version
            ]
        );

        const problem = problemResult.rows[0];

        // Create initial problem version as Approved
        await client.query(
            `INSERT INTO faq_problem_versions (
                problem_id, version_number, editor_id,
                change_summary, title, technology, project_name,
                module_name, error_message, problem_description,
                steps_to_reproduce, root_cause, review_status,
                snapshot_data
            )
            VALUES (
                $1,$2,$3,'Initial problem submission',
                $4,$5,$6,$7,$8,$9,$10,$11,
                'Approved',$12
            )`,
            [
                problem.id,
                version,
                req.user.id,
                data.title,
                data.technology,
                data.project_name,
                data.module_name || null,
                data.error_message || null,
                data.problem_description,
                data.steps_to_reproduce || null,
                data.root_cause || null,
                problem
            ]
        );

        let solution = null;

        // Create optional initial solution directly as Published
        if (data.solution) {
            const solutionData = data.solution;

            const solutionResult = await client.query(
                `INSERT INTO faq_solutions (
                    problem_id, user_id, title, description,
                    instructions, code_snippet, code_language,
                    status, verification_status, current_version
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,'Published','Verified Solution',$8)
                RETURNING *`,
                [
                    problem.id,
                    req.user.id,
                    solutionData.title,
                    solutionData.description || null,
                    solutionData.instructions,
                    solutionData.code_snippet || null,
                    solutionData.code_language || null,
                    version
                ]
            );

            solution = solutionResult.rows[0];

            // Create initial solution version as Approved
            await client.query(
                `INSERT INTO faq_solution_versions (
                    solution_id, version_number, editor_id,
                    change_summary, title, description,
                    instructions, code_snippet, code_language,
                    review_status, snapshot_data
                )
                VALUES (
                    $1,$2,$3,'Initial solution submission',
                    $4,$5,$6,$7,$8,'Approved',$9
                )`,
                [
                    solution.id,
                    version,
                    req.user.id,
                    solutionData.title,
                    solutionData.description || null,
                    solutionData.instructions,
                    solutionData.code_snippet || null,
                    solutionData.code_language || null,
                    solution
                ]
            );
        }

        await client.query('COMMIT');

        return res.status(201).json({
            success: true,
            message: 'Problem published successfully.',
            data: {
                problem,
                solution
            }
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error(
                    'FAQ transaction rollback failed:',
                    rollbackError
                );
            }
        }

        next(error);

    } finally {
        if (client) {
            client.release();
        }
    }
}

// ADD ALTERNATIVE SOLUTION

async function createSolution(req, res, next) {
    let client;

    try {
        const { createSolutionSchema } = require('../validators/faqValidator');
        const data = createSolutionSchema.parse(req.body);
        const { problemId } = req.params;

        client = await db.connect();
        await client.query('BEGIN');

        // Check that the problem is published
        const problemResult = await client.query(
            `SELECT id
       FROM faq_problems
       WHERE id = $1 AND status = 'Published'`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Published problem not found.'
            });
        }

        const version = '1.1';

        // Create alternative solution
        const solutionResult = await client.query(
            `INSERT INTO faq_solutions (
        problem_id, user_id, title, description,
        instructions, code_snippet, code_language,
        status, verification_status, current_version
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,'Published','Verified Solution',$8)
      RETURNING *`,
            [
                problemId,
                req.user.id,
                data.title,
                data.description || null,
                data.instructions,
                data.code_snippet || null,
                data.code_language || null,
                version
            ]
        );

        const solution = solutionResult.rows[0];

        // Create initial solution version
        await client.query(
            `INSERT INTO faq_solution_versions (
        solution_id, version_number, editor_id,
        change_summary, title, description,
        instructions, code_snippet, code_language,
        review_status, snapshot_data
      )
      VALUES ($1,$2,$3,'Initial solution submission',
        $4,$5,$6,$7,$8,'Approved',$9)`,
            [
                solution.id,
                version,
                req.user.id,
                data.title,
                data.description || null,
                data.instructions,
                data.code_snippet || null,
                data.code_language || null,
                solution
            ]
        );

        await client.query('COMMIT');

        return res.status(201).json({
            success: true,
            message: 'Alternative solution submitted for review.',
            data: { solution }
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('FAQ transaction rollback failed:', rollbackError);
            }
        }

        next(error);

    } finally {
        if (client) {
            client.release();
        }
    }
}



// VOTE ON A SOLUTION

async function voteSolution(req, res, next) {
    let client;

    try {
        const { voteSchema } = require('../validators/faqValidator');
        const { vote_type } = voteSchema.parse(req.body);
        const { solutionId } = req.params;

        client = await db.connect();
        await client.query('BEGIN');

        // Check published solution
        const solutionResult = await client.query(
            `SELECT id
       FROM faq_solutions
       WHERE id = $1 AND status = 'Published'`,
            [solutionId]
        );

        if (solutionResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Published solution not found.'
            });
        }

        // Insert or update employee vote
        await client.query(
            `INSERT INTO faq_solution_feedback
        (solution_id, user_id, vote_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (solution_id, user_id)
       DO UPDATE SET
         vote_type = EXCLUDED.vote_type,
         created_at = CURRENT_TIMESTAMP`,
            [solutionId, req.user.id, vote_type]
        );

        // Recalculate feedback counts
        const countResult = await client.query(
            `UPDATE faq_solutions
       SET
         helpful_count = (
           SELECT COUNT(*)
           FROM faq_solution_feedback
           WHERE solution_id = $1
             AND vote_type = 'helpful'
         ),
         not_helpful_count = (
           SELECT COUNT(*)
           FROM faq_solution_feedback
           WHERE solution_id = $1
             AND vote_type = 'not_helpful'
         )
       WHERE id = $1
       RETURNING helpful_count, not_helpful_count`,
            [solutionId]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Your feedback has been saved.',
            data: {
                ...countResult.rows[0],
                yourVote: vote_type
            }
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('FAQ transaction rollback failed:', rollbackError);
            }
        }

        next(error);

    } finally {
        if (client) {
            client.release();
        }
    }
}

// ADD COMMENT OR REPLY

async function addComment(req, res, next) {
    try {
        const { commentSchema } = require('../validators/faqValidator');
        const data = commentSchema.parse(req.body);
        const { problemId } = req.params;

        // Check whether the problem is published
        const problemResult = await db.query(
            `SELECT id
       FROM faq_problems
       WHERE id = $1 AND status = 'Published'`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Published problem not found.'
            });
        }

        // Verify parent comment and allow replies only to top-level comments
        if (data.parent_id) {
            const parentResult = await db.query(
                `SELECT id
         FROM faq_comments
         WHERE id = $1
           AND problem_id = $2
           AND parent_id IS NULL`,
                [data.parent_id, problemId]
            );

            if (parentResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Parent comment not found or is not a top-level comment.'
                });
            }
        }

        // Save comment or reply
        const result = await db.query(
            `INSERT INTO faq_comments (
        problem_id, user_id, parent_id, content
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *`,
            [
                problemId,
                req.user.id,
                data.parent_id || null,
                data.content
            ]
        );

        return res.status(201).json({
            success: true,
            message: data.parent_id
                ? 'Reply added successfully.'
                : 'Comment added successfully.',
            data: {
                comment: result.rows[0]
            }
        });

    } catch (error) {
        next(error);
    }
}


// GET COMMENTS AND REPLIES

async function getComments(req, res, next) {
    try {
        const { problemId } = req.params;

        // Verify that the problem is published
        const problemResult = await db.query(
            `SELECT id
       FROM faq_problems
       WHERE id = $1 AND status = 'Published'`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Published problem not found.'
            });
        }

        // Fetch top-level comments and replies
        const result = await db.query(
            `SELECT
        c.id,
        c.problem_id,
        c.parent_id,
        c.content,
        c.created_at,
        c.updated_at,
        u.id AS user_id,
        u.name AS user_name
       FROM faq_comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.problem_id = $1
       ORDER BY
         CASE WHEN c.parent_id IS NULL THEN c.id ELSE c.parent_id END,
         CASE WHEN c.parent_id IS NULL THEN 0 ELSE 1 END,
         c.created_at ASC`,
            [problemId]
        );

        return res.status(200).json({
            success: true,
            message: 'Comments fetched successfully.',
            data: {
                comments: result.rows
            }
        });

    } catch (error) {
        next(error);
    }
}


// SUGGEST AN UPDATE

async function suggestUpdate(req, res, next) {
    try {
        const data = suggestedUpdateSchema.parse(req.body);
        const { problemId } = req.params;

        // Check that the problem is published
        const problemResult = await db.query(
            `SELECT id
       FROM faq_problems
       WHERE id = $1 AND status = 'Published'`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Published problem not found.'
            });
        }

        // Verify published solution for solution updates
        if (data.update_type === 'solution_update') {
            const solutionResult = await db.query(
                `SELECT id
         FROM faq_solutions
         WHERE id = $1
           AND problem_id = $2
           AND status = 'Published'`,
                [data.solution_id, problemId]
            );

            if (solutionResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Published solution not found for this problem.'
                });
            }
        }

        // Ensure at least one actual change is proposed
        const proposedFields = [
            data.proposed_title,
            data.proposed_description,
            data.proposed_instructions,
            data.proposed_code_snippet,
            data.proposed_error_message,
            data.proposed_steps_to_reproduce,
            data.proposed_root_cause,
            data.proposed_data &&
            Object.keys(data.proposed_data).length > 0
        ];

        if (!proposedFields.some(value =>
            value !== undefined && value !== null && value !== ''
        )) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one proposed change.'
            });
        }

        const result = await db.query(
            `INSERT INTO faq_suggested_updates (
        problem_id,
        solution_id,
        update_type,
        contributor_id,
        change_summary,
        proposed_title,
        proposed_description,
        proposed_instructions,
        proposed_code_snippet,
        proposed_error_message,
        proposed_steps_to_reproduce,
        proposed_root_cause,
        proposed_data,
        status
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,
        'Update Pending Review'
      )
      RETURNING *`,
            [
                problemId,
                data.update_type === 'solution_update'
                    ? data.solution_id
                    : null,
                data.update_type,
                req.user.id,
                data.change_summary,
                data.proposed_title || null,
                data.proposed_description || null,
                data.proposed_instructions || null,
                data.proposed_code_snippet || null,
                data.proposed_error_message || null,
                data.proposed_steps_to_reproduce || null,
                data.proposed_root_cause || null,
                data.proposed_data || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Update suggestion submitted for admin review.',
            data: {
                suggestedUpdate: result.rows[0]
            }
        });

    } catch (error) {
        next(error);
    }
}


// GET ALL PENDING REVIEWS

async function getPendingReviews(req, res, next) {
    try {
        const [problems, solutions, updates] = await Promise.all([
            // Pending problems
            db.query(
                `SELECT
          p.id,
          p.title,
          p.technology,
          p.project_name,
          p.module_name,
          p.error_message,
          p.problem_description,
          p.steps_to_reproduce,
          p.root_cause,
          p.current_version,
          p.created_at,
          u.name AS contributor_name
         FROM faq_problems p
         JOIN users u ON u.id = p.user_id
         WHERE p.status = 'Pending Review'
         ORDER BY p.created_at ASC`
            ),

            // Pending solutions
            db.query(
                `SELECT
          s.id,
          s.problem_id,
          s.title,
          s.description,
          s.instructions,
          s.code_snippet,
          s.code_language,
          s.current_version,
          s.created_at,
          u.name AS contributor_name,
          p.title AS problem_title
         FROM faq_solutions s
         JOIN users u ON u.id = s.user_id
         JOIN faq_problems p ON p.id = s.problem_id
         WHERE s.status = 'Pending Review'
         ORDER BY s.created_at ASC`
            ),

            // Pending suggested updates
            db.query(
                `SELECT
          su.*,
          u.name AS contributor_name,
          p.title AS problem_title,
          s.title AS solution_title
         FROM faq_suggested_updates su
         JOIN users u ON u.id = su.contributor_id
         JOIN faq_problems p ON p.id = su.problem_id
         LEFT JOIN faq_solutions s ON s.id = su.solution_id
         WHERE su.status = 'Update Pending Review'
         ORDER BY su.created_at ASC`
            )
        ]);

        return res.status(200).json({
            success: true,
            message: 'Pending reviews fetched successfully.',
            data: {
                problems: problems.rows,
                solutions: solutions.rows,
                updates: updates.rows
            }
        });

    } catch (error) {
        next(error);
    }
}


// REVIEW A PROBLEM

async function reviewProblem(req, res, next) {
    let client;

    try {
        const { reviewDecisionSchema } = require('../validators/faqValidator');
        const data = reviewDecisionSchema.parse(req.body);
        const { problemId } = req.params;

        client = await db.connect();
        await client.query('BEGIN');

        const problemResult = await client.query(
            `SELECT id, current_version
       FROM faq_problems
       WHERE id = $1
         AND status = 'Pending Review'
       FOR UPDATE`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Pending problem not found.'
            });
        }

        const problem = problemResult.rows[0];

        const newStatus = data.decision === 'Approved'
            ? 'Published'
            : 'Rejected';

        await client.query(
            `UPDATE faq_problems
       SET status = $1,
           reviewer_id = $2,
           reviewer_feedback = $3,
           reviewed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
            [
                newStatus,
                req.user.id,
                data.reviewer_feedback || null,
                problemId
            ]
        );

        const versionResult = await client.query(
            `UPDATE faq_problem_versions
       SET review_status = $1
       WHERE problem_id = $2
         AND version_number = $3
       RETURNING id`,
            [data.decision, problemId, problem.current_version]
        );

        if (versionResult.rows.length === 0) {
            throw new Error('Problem version history record not found.');
        }

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: `Problem ${newStatus.toLowerCase()} successfully.`,
            data: {
                problemId,
                status: newStatus,
                currentVersion: problem.current_version,
                reviewerId: req.user.id,
                reviewerFeedback: data.reviewer_feedback || null
            }
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('FAQ transaction rollback failed:', rollbackError);
            }
        }

        next(error);

    } finally {
        if (client) {
            client.release();
        }
    }
}

// REVIEW A SOLUTION

async function reviewSolution(req, res, next) {
    let client;

    try {
        const { reviewDecisionSchema } = require('../validators/faqValidator');
        const data = reviewDecisionSchema.parse(req.body);
        const { solutionId } = req.params;

        client = await db.connect();
        await client.query('BEGIN');

        const solutionResult = await client.query(
            `SELECT id, current_version
       FROM faq_solutions
       WHERE id = $1
         AND status = 'Pending Review'
       FOR UPDATE`,
            [solutionId]
        );

        if (solutionResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Pending solution not found.'
            });
        }

        const solution = solutionResult.rows[0];

        const newStatus = data.decision === 'Approved'
            ? 'Published'
            : 'Rejected';

        await client.query(
            `UPDATE faq_solutions
       SET status = $1,
           reviewer_id = $2,
           reviewer_feedback = $3,
           reviewed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
            [
                newStatus,
                req.user.id,
                data.reviewer_feedback || null,
                solutionId
            ]
        );

        const versionResult = await client.query(
            `UPDATE faq_solution_versions
       SET review_status = $1
       WHERE solution_id = $2
         AND version_number = $3
       RETURNING id`,
            [data.decision, solutionId, solution.current_version]
        );

        if (versionResult.rows.length === 0) {
            throw new Error('Solution version history record not found.');
        }

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: `Solution ${newStatus.toLowerCase()} successfully.`,
            data: {
                solutionId,
                status: newStatus,
                currentVersion: solution.current_version,
                reviewerId: req.user.id,
                reviewerFeedback: data.reviewer_feedback || null
            }
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('FAQ transaction rollback failed:', rollbackError);
            }
        }

        next(error);

    } finally {
        if (client) {
            client.release();
        }
    }
}

// REVIEW A SUGGESTED UPDATE
async function reviewSuggestedUpdate(req, res, next) {
    let client;

    try {
        const { reviewDecisionSchema } = require('../validators/faqValidator');
        const data = reviewDecisionSchema.parse(req.body);
        const { updateId } = req.params;

        client = await db.connect();
        await client.query('BEGIN');

        const updateResult = await client.query(
            `SELECT *
       FROM faq_suggested_updates
       WHERE id = $1
       AND status = 'Update Pending Review'
       FOR UPDATE`,
            [updateId]
        );

        if (updateResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Pending suggested update not found.'
            });
        }

        const update = updateResult.rows[0];

        if (data.decision === 'Approved') {
            if (update.update_type === 'problem_update') {
                const problemResult = await client.query(
                    `SELECT * FROM faq_problems
           WHERE id = $1 AND status = 'Published'
           FOR UPDATE`,
                    [update.problem_id]
                );

                if (problemResult.rows.length === 0) {
                    throw new Error('Published problem not found.');
                }

                const oldProblem = problemResult.rows[0];
                const versionParts = String(oldProblem.current_version).split('.');

                if (
                    versionParts.length !== 2 ||
                    !versionParts.every(part => /^\d+$/.test(part))
                ) {
                    throw new Error('Invalid problem version format.');
                }

                const newVersion = `${versionParts[0]}.${Number(versionParts[1]) + 1}`;

                const updatedProblem = {
                    ...oldProblem,
                    title: update.proposed_title ?? oldProblem.title,
                    error_message: update.proposed_error_message ?? oldProblem.error_message,
                    problem_description: update.proposed_description ?? oldProblem.problem_description,
                    steps_to_reproduce: update.proposed_steps_to_reproduce ?? oldProblem.steps_to_reproduce,
                    root_cause: update.proposed_root_cause ?? oldProblem.root_cause
                };

                await client.query(
                    `UPDATE faq_problems
           SET title = $1,
               error_message = $2,
               problem_description = $3,
               steps_to_reproduce = $4,
               root_cause = $5,
               current_version = $6,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $7`,
                    [
                        updatedProblem.title,
                        updatedProblem.error_message,
                        updatedProblem.problem_description,
                        updatedProblem.steps_to_reproduce,
                        updatedProblem.root_cause,
                        newVersion,
                        update.problem_id
                    ]
                );

                await client.query(
                    `INSERT INTO faq_problem_versions (
            problem_id, version_number, editor_id,
            change_summary, title, technology, project_name,
            module_name, error_message, problem_description,
            steps_to_reproduce, root_cause, review_status,
            snapshot_data
          )
          VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
            'Approved',$13
          )`,
                    [
                        update.problem_id,
                        newVersion,
                        update.contributor_id,
                        update.change_summary,
                        updatedProblem.title,
                        updatedProblem.technology,
                        updatedProblem.project_name,
                        updatedProblem.module_name,
                        updatedProblem.error_message,
                        updatedProblem.problem_description,
                        updatedProblem.steps_to_reproduce,
                        updatedProblem.root_cause,
                        { ...updatedProblem, current_version: newVersion }
                    ]
                );
            } else {
                const solutionResult = await client.query(
                    `SELECT * FROM faq_solutions
           WHERE id = $1 AND problem_id = $2
           AND status = 'Published'
           FOR UPDATE`,
                    [update.solution_id, update.problem_id]
                );

                if (solutionResult.rows.length === 0) {
                    throw new Error('Published solution not found.');
                }

                const oldSolution = solutionResult.rows[0];
                const versionParts = String(oldSolution.current_version).split('.');

                if (
                    versionParts.length !== 2 ||
                    !versionParts.every(part => /^\d+$/.test(part))
                ) {
                    throw new Error('Invalid solution version format.');
                }

                const newVersion = `${versionParts[0]}.${Number(versionParts[1]) + 1}`;


                const proposedData = update.proposed_data || {};

                const updatedSolution = {
                    ...oldSolution,
                    title: update.proposed_title ?? proposedData.title ?? oldSolution.title,
                    description: update.proposed_description ?? proposedData.description ?? oldSolution.description,
                    instructions: update.proposed_instructions ?? proposedData.instructions ?? oldSolution.instructions,
                    code_snippet: update.proposed_code_snippet ?? proposedData.code_snippet ?? oldSolution.code_snippet,
                    code_language: proposedData.code_language ?? oldSolution.code_language
                };


                await client.query(
                    `UPDATE faq_solutions
           SET title = $1,
               description = $2,
               instructions = $3,
               code_snippet = $4,
               current_version = $5,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $6`,
                    [
                        updatedSolution.title,
                        updatedSolution.description,
                        updatedSolution.instructions,
                        updatedSolution.code_snippet,
                        newVersion,
                        update.solution_id
                    ]
                );

                await client.query(
                    `INSERT INTO faq_solution_versions (
            solution_id, version_number, editor_id,
            change_summary, title, description,
            instructions, code_snippet, code_language,
            review_status, snapshot_data
          )
          VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,'Approved',$10
          )`,
                    [
                        update.solution_id,
                        newVersion,
                        update.contributor_id,
                        update.change_summary,
                        updatedSolution.title,
                        updatedSolution.description,
                        updatedSolution.instructions,
                        updatedSolution.code_snippet,
                        updatedSolution.code_language,
                        { ...updatedSolution, current_version: newVersion }
                    ]
                );
            }
        }

        const finalStatus = data.decision === 'Approved'
            ? 'Approved'
            : 'Rejected';

        await client.query(
            `UPDATE faq_suggested_updates
       SET status = $1,
           reviewer_id = $2,
           reviewer_feedback = $3,
           reviewed_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
            [
                finalStatus,
                req.user.id,
                data.reviewer_feedback || null,
                updateId
            ]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: `Suggested update ${finalStatus.toLowerCase()} successfully.`,
            data: {
                updateId,
                status: finalStatus
            }
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('FAQ transaction rollback failed:', rollbackError);
            }
        }

        next(error);

    } finally {
        if (client) {
            client.release();
        }
    }
}


// GET PROBLEM DETAILS

async function getProblemDetails(req, res, next) {
    try {
        const { problemId } = req.params;

        // Increment the view count for a published problem
        const problemResult = await db.query(
            `UPDATE faq_problems
       SET views_count = COALESCE(views_count, 0) + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
         AND status = 'Published'
       RETURNING *`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Published problem not found.'
            });
        }

        // Fetch contributor details
        const contributorResult = await db.query(
            `SELECT name
       FROM users
       WHERE id = $1`,
            [problemResult.rows[0].user_id]
        );

        const problem = {
            ...problemResult.rows[0],
            contributor_name: contributorResult.rows[0]?.name || null
        };

        // Fetch published solutions
        const solutionsResult = await db.query(
            `SELECT
        s.*,
        u.name AS contributor_name
       FROM faq_solutions s
       LEFT JOIN users u ON u.id = s.user_id
       WHERE s.problem_id = $1
         AND s.status = 'Published'
       ORDER BY s.helpful_count DESC, s.created_at ASC`,
            [problemId]
        );

        return res.status(200).json({
            success: true,
            message: 'Problem details fetched successfully.',
            data: {
                problem,
                solutions: solutionsResult.rows
            }
        });

    } catch (error) {
        next(error);
    }
}

// GET PROBLEM VERSION HISTORY

async function getProblemVersionHistory(req, res, next) {
    try {
        const { problemId } = req.params;

        // Verify that the problem is published
        const problemResult = await db.query(
            `SELECT id, title, current_version
       FROM faq_problems
       WHERE id = $1 AND status = 'Published'`,
            [problemId]
        );

        if (problemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Published problem not found.'
            });
        }

        // Fetch approved versions
        const versionsResult = await db.query(
            `SELECT
        pv.id,
        pv.version_number,
        pv.editor_id,
        u.name AS editor_name,
        pv.change_summary,
        pv.title,
        pv.technology,
        pv.project_name,
        pv.module_name,
        pv.error_message,
        pv.problem_description,
        pv.steps_to_reproduce,
        pv.root_cause,
        pv.snapshot_data,
        pv.review_status,
        pv.created_at
       FROM faq_problem_versions pv
       JOIN users u ON u.id = pv.editor_id
       WHERE pv.problem_id = $1
         AND pv.review_status = 'Approved'
       ORDER BY pv.created_at DESC`,
            [problemId]
        );

        return res.status(200).json({
            success: true,
            message: 'Problem version history fetched successfully.',
            data: {
                currentVersion: problemResult.rows[0].current_version,
                versions: versionsResult.rows
            }
        });

    } catch (error) {
        next(error);
    }
}

// GET SOLUTION VERSION HISTORY

async function getSolutionVersionHistory(req, res, next) {
    try {
        const { solutionId } = req.params;

        const solutionResult = await db.query(
            `SELECT id, title, current_version
       FROM faq_solutions
       WHERE id = $1 AND status = 'Published'`,
            [solutionId]
        );

        if (solutionResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Published solution not found.'
            });
        }

        const versionsResult = await db.query(
            `SELECT
        sv.id,
        sv.version_number,
        sv.editor_id,
        u.name AS editor_name,
        sv.change_summary,
        sv.title,
        sv.description,
        sv.instructions,
        sv.code_snippet,
        sv.code_language,
        sv.snapshot_data,
        sv.review_status,
        sv.created_at
       FROM faq_solution_versions sv
       JOIN users u ON u.id = sv.editor_id
       WHERE sv.solution_id = $1
         AND sv.review_status = 'Approved'
       ORDER BY sv.created_at DESC`,
            [solutionId]
        );

        return res.status(200).json({
            success: true,
            message: 'Solution version history fetched successfully.',
            data: {
                currentVersion: solutionResult.rows[0].current_version,
                versions: versionsResult.rows
            }
        });

    } catch (error) {
        next(error);
    }
}


// GET MY CONTRIBUTIONS

async function getMyContributions(req, res, next) {
    try {
        const userId = req.user.id;

        const [problems, solutions, updates] = await Promise.all([
            // Problems submitted by the employee
            db.query(
                `SELECT
          id,
          title,
          technology,
          project_name,
          current_version,
          status,
          reviewer_feedback,
          created_at,
          reviewed_at
         FROM faq_problems
         WHERE user_id = $1
         ORDER BY p.created_at DESC`,
                [userId]
            ),

            // Solutions submitted by the employee
            db.query(
                `SELECT
          s.id,
          s.problem_id,
          s.title,
          s.current_version,
          s.status,
          s.reviewer_feedback,
          s.created_at,
          s.reviewed_at,
          p.title AS problem_title
         FROM faq_solutions s
         JOIN faq_problems p ON p.id = s.problem_id
         WHERE s.user_id = $1
         ORDER BY s.created_at DESC`,
                [userId]
            ),

            // Suggested problem and solution updates
            db.query(
                `SELECT
          su.id,
          su.problem_id,
          su.solution_id,
          su.update_type,
          su.change_summary,
          su.status,
          su.reviewer_feedback,
          su.created_at,
          su.reviewed_at,
          p.title AS problem_title,
          s.title AS solution_title
         FROM faq_suggested_updates su
         JOIN faq_problems p ON p.id = su.problem_id
         LEFT JOIN faq_solutions s ON s.id = su.solution_id
         WHERE su.contributor_id = $1
         ORDER BY su.created_at DESC`,
                [userId]
            )
        ]);

        return res.status(200).json({
            success: true,
            message: 'Your contributions fetched successfully.',
            data: {
                problems: problems.rows,
                solutions: solutions.rows,
                updates: updates.rows
            }
        });

    } catch (error) {
        next(error);
    }
}

// UPLOAD FAQ ATTACHMENT

async function uploadFAQAttachment(req, res, next) {
    try {
        const { problemId } = req.params;
        const { solution_id } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({
                success: false,
                message: 'Please select a file to upload.'
            });
        }

        if (!solution_id && !problemId) {
            return res.status(400).json({
                success: false,
                message: 'Problem or solution ID is required.'
            });
        }

        if (solution_id) {
            const result = await db.query(
                `SELECT s.id
     FROM faq_solutions s
     INNER JOIN faq_problems p ON p.id = s.problem_id
     WHERE s.id = $1
       AND s.status = 'Published'
       AND p.status = 'Published'`,
                [solution_id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Published solution not found for this problem.'
                });
            }
        } else {
            const result = await db.query(
                `SELECT id
         FROM faq_problems
         WHERE id = $1 AND status = 'Published'`,
                [problemId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Published problem not found.'
                });
            }
        }

        const saved = await storageService.saveFile(file);

        try {
            const result = await db.query(
                `INSERT INTO faq_attachments (
          problem_id,
          solution_id,
          uploader_id,
          original_name,
          storage_key,
          mime_type,
          file_size
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING *`,
                [
                    solution_id ? null : problemId,
                    solution_id || null,
                    req.user.id,
                    saved.originalName,
                    saved.storageKey,
                    saved.mimeType,
                    saved.size
                ]
            );

            return res.status(201).json({
                success: true,
                message: 'FAQ attachment uploaded successfully.',
                data: {
                    attachment: result.rows[0]
                }
            });

        } catch (error) {
            await storageService.deleteFile(saved.storageKey);
            throw error;
        }

    } catch (error) {
        next(error);
    }
}

// GET FAQ ATTACHMENTS
async function getFAQAttachments(req, res, next) {
    try {
        const { problemId } = req.params;
        const { solution_id } = req.query;

        let result;

        if (solution_id) {
            // Only show attachments of published solutions
            result = await db.query(
                `SELECT
          a.id,
          a.solution_id,
          a.uploader_id,
          a.original_name,
          a.mime_type,
          a.file_size,
          a.created_at
         FROM faq_attachments a
         INNER JOIN faq_solutions s
           ON s.id = a.solution_id
         WHERE a.solution_id = $1
           AND s.status = 'Published'
         ORDER BY a.created_at DESC`,
                [solution_id]
            );

            // Verify that the solution is published
            const solutionCheck = await db.query(
                `SELECT id FROM faq_solutions
         WHERE id = $1 AND status = 'Published'`,
                [solution_id]
            );

            if (solutionCheck.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Published solution not found.'
                });
            }
        } else {
            // Only show attachments of published problems
            const problemCheck = await db.query(
                `SELECT id FROM faq_problems
         WHERE id = $1 AND status = 'Published'`,
                [problemId]
            );

            if (problemCheck.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Published problem not found.'
                });
            }

            result = await db.query(
                `SELECT
          id,
          problem_id,
          uploader_id,
          original_name,
          mime_type,
          file_size,
          created_at
         FROM faq_attachments
         WHERE problem_id = $1
         ORDER BY p.created_at DESC`,
                [problemId]
            );
        }

        return res.status(200).json({
            success: true,
            message: 'FAQ attachments fetched successfully.',
            data: {
                attachments: result.rows
            }
        });

    } catch (error) {
        next(error);
    }
}

// DOWNLOAD FAQ ATTACHMENT

async function downloadFAQAttachment(req, res, next) {
    try {
        const { attachmentId } = req.params;

        const result = await db.query(
            `SELECT
        a.id,
        a.original_name,
        a.storage_key,
        a.mime_type,
        p.status AS problem_status,
        s.status AS solution_status
       FROM faq_attachments a
       LEFT JOIN faq_problems p ON p.id = a.problem_id
       LEFT JOIN faq_solutions s ON s.id = a.solution_id
       WHERE a.id = $1`,
            [attachmentId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Attachment not found.'
            });
        }

        const attachment = result.rows[0];

        // Allow downloads only for published content
        if (
            attachment.problem_status !== 'Published' &&
            attachment.solution_status !== 'Published'
        ) {
            return res.status(404).json({
                success: false,
                message: 'Attachment is not available.'
            });
        }

        const filePath = await storageService.getFilePath(
            attachment.storage_key
        );

<<<<<<< HEAD
        if (filePath) {
            return res.download(
                filePath,
                attachment.original_name,
                (error) => {
                    if (error && !res.headersSent) {
                        next(error);
                    }
                }
            );
        }

        const fileStreamData = await storageService.getFileStream(
            attachment.storage_key
        );

        if (!fileStreamData) {
=======
        if (!filePath) {
>>>>>>> origin/main
            return res.status(404).json({
                success: false,
                message: 'Attachment file is missing from storage.'
            });
        }

<<<<<<< HEAD
        res.setHeader(
            'Content-Type',
            attachment.mime_type || fileStreamData.mimeType || 'application/octet-stream'
        );
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${encodeURIComponent(attachment.original_name)}"`
        );
        return fileStreamData.stream.pipe(res);
=======
        return res.download(
            filePath,
            attachment.original_name,
            (error) => {
                if (error && !res.headersSent) {
                    next(error);
                }
            }
        );
>>>>>>> origin/main

    } catch (error) {
        next(error);
    }
}

module.exports = {
    getOverview,
    getProblems,
    checkSimilarProblems,
    createProblem,
    createSolution,
    voteSolution,
    addComment,
    getComments,
    suggestUpdate,
    getPendingReviews,
    reviewProblem,
    reviewSolution,
    reviewSuggestedUpdate,
    getProblemDetails,
    getProblemVersionHistory,
    getSolutionVersionHistory,
    getMyContributions,
    uploadFAQAttachment,
    getFAQAttachments,
    downloadFAQAttachment
};
