-- ============================================================================
-- Migration: 002_developer_faq_schema.sql
-- Description: Developer FAQ Module (Technical Problem & Solution Library)
-- Tables:
--   1. faq_problems
--   2. faq_problem_versions
--   3. faq_solutions
--   4. faq_solution_versions
--   5. faq_suggested_updates
--   6. faq_solution_feedback
--   7. faq_comments
--   8. faq_attachments
-- ============================================================================

-- Ensure pgcrypto extension is active for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Table 1: faq_problems
-- Stores primary technical problem submissions
-- Note: error_fingerprint is indexed for duplicate search, but NOT unique,
-- allowing similarity warnings without blocking submission.
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_problems (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL CHECK (char_length(trim(title)) > 0),
    technology VARCHAR(100) NOT NULL CHECK (char_length(trim(technology)) > 0),
    project_name VARCHAR(150) NOT NULL CHECK (char_length(trim(project_name)) > 0),
    module_name VARCHAR(150),
    error_message TEXT,
    problem_description TEXT NOT NULL CHECK (char_length(trim(problem_description)) > 0),
    steps_to_reproduce TEXT,
    root_cause TEXT,
    error_fingerprint VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'Pending Review' CHECK (status IN ('Pending Review', 'Published', 'Rejected')),
    current_version VARCHAR(20) NOT NULL DEFAULT '1.1',
    views_count INTEGER NOT NULL DEFAULT 0 CHECK (views_count >= 0),
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewer_feedback TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- Table 2: faq_problem_versions
-- Complete and immutable version history snapshots for problems.
-- Version numbers (e.g. 1.1, 1.2) are unique per problem.
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_problem_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES faq_problems(id) ON DELETE CASCADE,
    version_number VARCHAR(20) NOT NULL CHECK (char_length(trim(version_number)) > 0),
    editor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    change_summary TEXT NOT NULL CHECK (char_length(trim(change_summary)) > 0),
    title VARCHAR(300) NOT NULL,
    technology VARCHAR(100) NOT NULL,
    project_name VARCHAR(150) NOT NULL,
    module_name VARCHAR(150),
    error_message TEXT,
    problem_description TEXT NOT NULL,
    steps_to_reproduce TEXT,
    root_cause TEXT,
    error_fingerprint VARCHAR(255),
    review_status VARCHAR(50) NOT NULL DEFAULT 'Approved' CHECK (review_status IN ('Approved', 'Pending Review', 'Rejected')),
    snapshot_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_faq_problem_version UNIQUE (problem_id, version_number)
);

-- ============================================================================
-- Table 3: faq_solutions
-- Stores multiple solutions per technical problem.
-- Composite UNIQUE (id, problem_id) enables cross-table referential integrity.
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_solutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES faq_problems(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL CHECK (char_length(trim(title)) > 0),
    description TEXT,
    instructions TEXT NOT NULL CHECK (char_length(trim(instructions)) > 0),
    code_snippet TEXT,
    code_language VARCHAR(50) DEFAULT 'javascript',
    status VARCHAR(50) NOT NULL DEFAULT 'Pending Review' CHECK (status IN ('Pending Review', 'Published', 'Rejected')),
    verification_status VARCHAR(50) NOT NULL DEFAULT 'Verified Solution' CHECK (verification_status IN ('Verified Solution', 'Unverified', 'Outdated', 'Not Working')),
    current_version VARCHAR(20) NOT NULL DEFAULT '1.1',
    helpful_count INTEGER NOT NULL DEFAULT 0 CHECK (helpful_count >= 0),
    not_helpful_count INTEGER NOT NULL DEFAULT 0 CHECK (not_helpful_count >= 0),
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewer_feedback TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_faq_solutions_id_problem UNIQUE (id, problem_id)
);

-- ============================================================================
-- Table 4: faq_solution_versions
-- Complete and immutable version history snapshots for solutions.
-- Version numbers (e.g. 1.1, 1.2) are unique per solution and independent from problem versions.
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_solution_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    solution_id UUID NOT NULL REFERENCES faq_solutions(id) ON DELETE CASCADE,
    version_number VARCHAR(20) NOT NULL CHECK (char_length(trim(version_number)) > 0),
    editor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    change_summary TEXT NOT NULL CHECK (char_length(trim(change_summary)) > 0),
    title VARCHAR(300) NOT NULL,
    description TEXT,
    instructions TEXT NOT NULL,
    code_snippet TEXT,
    code_language VARCHAR(50) DEFAULT 'javascript',
    review_status VARCHAR(50) NOT NULL DEFAULT 'Approved' CHECK (review_status IN ('Approved', 'Pending Review', 'Rejected')),
    snapshot_data JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_faq_solution_version UNIQUE (solution_id, version_number)
);

-- ============================================================================
-- Table 5: faq_suggested_updates
-- Proposed updates to problems or solutions requiring review before publication.
-- Pending updates remain isolated here and never overwrite published records until approved.
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_suggested_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES faq_problems(id) ON DELETE CASCADE,
    solution_id UUID,
    update_type VARCHAR(50) NOT NULL CHECK (update_type IN ('problem_update', 'solution_update')),
    contributor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    change_summary TEXT NOT NULL CHECK (char_length(trim(change_summary)) > 0),
    proposed_title VARCHAR(300),
    proposed_description TEXT,
    proposed_instructions TEXT,
    proposed_code_snippet TEXT,
    proposed_error_message TEXT,
    proposed_steps_to_reproduce TEXT,
    proposed_root_cause TEXT,
    proposed_data JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'Update Pending Review' CHECK (status IN ('Update Pending Review', 'Approved', 'Rejected')),
    reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewer_feedback TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Requirement 2: Enforce type-target correspondence
    CONSTRAINT chk_faq_suggested_updates_type_target CHECK (
        (update_type = 'problem_update' AND solution_id IS NULL) OR
        (update_type = 'solution_update' AND solution_id IS NOT NULL)
    ),
    -- Requirement 3: Enforce that the referenced solution belongs to the referenced problem
    CONSTRAINT fk_faq_suggested_updates_solution_problem
        FOREIGN KEY (solution_id, problem_id)
        REFERENCES faq_solutions(id, problem_id)
        ON DELETE CASCADE
);

-- ============================================================================
-- Table 6: faq_solution_feedback
-- Tracks Helpful / Not Helpful feedback per solution and user (1 vote per user)
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_solution_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    solution_id UUID NOT NULL REFERENCES faq_solutions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vote_type VARCHAR(20) NOT NULL CHECK (vote_type IN ('helpful', 'not_helpful')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_faq_solution_feedback_user UNIQUE (solution_id, user_id)
);

-- ============================================================================
-- Table 7: faq_comments
-- Threaded discussions and replies for problem troubleshooting
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID NOT NULL REFERENCES faq_problems(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES faq_comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL CHECK (char_length(trim(content)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- Table 8: faq_attachments
-- Stores screenshots, log excerpts, and code files attached to problems/solutions.
-- Requirement 1: Exactly one of problem_id or solution_id must be non-NULL.
-- ============================================================================
CREATE TABLE IF NOT EXISTS faq_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    problem_id UUID REFERENCES faq_problems(id) ON DELETE CASCADE,
    solution_id UUID REFERENCES faq_solutions(id) ON DELETE CASCADE,
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_name VARCHAR(255) NOT NULL CHECK (char_length(trim(original_name)) > 0),
    storage_key TEXT NOT NULL CHECK (char_length(trim(storage_key)) > 0),
    mime_type VARCHAR(150),
    file_size BIGINT CHECK (file_size > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Requirement 1: Exactly one target required
    CONSTRAINT chk_faq_attachments_target CHECK (
        (problem_id IS NOT NULL AND solution_id IS NULL) OR
        (problem_id IS NULL AND solution_id IS NOT NULL)
    )
);

-- ============================================================================
-- Performance and Search Indexes
-- ============================================================================

-- Table 1: faq_problems indexes
CREATE INDEX IF NOT EXISTS idx_faq_problems_user_id ON faq_problems(user_id);
CREATE INDEX IF NOT EXISTS idx_faq_problems_status ON faq_problems(status);
CREATE INDEX IF NOT EXISTS idx_faq_problems_technology ON faq_problems(technology);
CREATE INDEX IF NOT EXISTS idx_faq_problems_project_name ON faq_problems(project_name);
CREATE INDEX IF NOT EXISTS idx_faq_problems_error_fingerprint ON faq_problems(error_fingerprint);
CREATE INDEX IF NOT EXISTS idx_faq_problems_created_at ON faq_problems(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_faq_problems_user_status ON faq_problems(user_id, status);

-- Full-text search index for real-time problem duplicate detection & search
CREATE INDEX IF NOT EXISTS idx_faq_problems_search ON faq_problems USING gin(
    to_tsvector('english', title || ' ' || COALESCE(error_message, '') || ' ' || problem_description)
);

-- Table 2: faq_problem_versions indexes
CREATE INDEX IF NOT EXISTS idx_faq_problem_versions_problem_id ON faq_problem_versions(problem_id);
CREATE INDEX IF NOT EXISTS idx_faq_problem_versions_editor_id ON faq_problem_versions(editor_id);
CREATE INDEX IF NOT EXISTS idx_faq_problem_versions_created_at ON faq_problem_versions(created_at DESC);

-- Table 3: faq_solutions indexes
CREATE INDEX IF NOT EXISTS idx_faq_solutions_problem_id ON faq_solutions(problem_id);
CREATE INDEX IF NOT EXISTS idx_faq_solutions_problem_status ON faq_solutions(problem_id, status);
CREATE INDEX IF NOT EXISTS idx_faq_solutions_user_id ON faq_solutions(user_id);
CREATE INDEX IF NOT EXISTS idx_faq_solutions_status ON faq_solutions(status);
CREATE INDEX IF NOT EXISTS idx_faq_solutions_verification_status ON faq_solutions(verification_status);
CREATE INDEX IF NOT EXISTS idx_faq_solutions_created_at ON faq_solutions(created_at DESC);

-- Table 4: faq_solution_versions indexes
CREATE INDEX IF NOT EXISTS idx_faq_solution_versions_solution_id ON faq_solution_versions(solution_id);
CREATE INDEX IF NOT EXISTS idx_faq_solution_versions_editor_id ON faq_solution_versions(editor_id);
CREATE INDEX IF NOT EXISTS idx_faq_solution_versions_created_at ON faq_solution_versions(created_at DESC);

-- Table 5: faq_suggested_updates indexes
CREATE INDEX IF NOT EXISTS idx_faq_suggested_updates_problem_id ON faq_suggested_updates(problem_id);
CREATE INDEX IF NOT EXISTS idx_faq_suggested_updates_solution_id ON faq_suggested_updates(solution_id);
CREATE INDEX IF NOT EXISTS idx_faq_suggested_updates_contributor_id ON faq_suggested_updates(contributor_id);
CREATE INDEX IF NOT EXISTS idx_faq_suggested_updates_status ON faq_suggested_updates(status);
CREATE INDEX IF NOT EXISTS idx_faq_suggested_updates_status_created ON faq_suggested_updates(status, created_at DESC);

-- Table 6: faq_solution_feedback indexes
CREATE INDEX IF NOT EXISTS idx_faq_solution_feedback_solution_id ON faq_solution_feedback(solution_id);
CREATE INDEX IF NOT EXISTS idx_faq_solution_feedback_user_id ON faq_solution_feedback(user_id);

-- Table 7: faq_comments indexes
CREATE INDEX IF NOT EXISTS idx_faq_comments_problem_id ON faq_comments(problem_id);
CREATE INDEX IF NOT EXISTS idx_faq_comments_problem_created ON faq_comments(problem_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_faq_comments_user_id ON faq_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_faq_comments_parent_id ON faq_comments(parent_id);

-- Table 8: faq_attachments indexes
CREATE INDEX IF NOT EXISTS idx_faq_attachments_problem_id ON faq_attachments(problem_id);
CREATE INDEX IF NOT EXISTS idx_faq_attachments_solution_id ON faq_attachments(solution_id);
CREATE INDEX IF NOT EXISTS idx_faq_attachments_uploader_id ON faq_attachments(uploader_id);
