-- High-quality composite and functional indexes for KnowledgeHub & Developer FAQ

-- Users: fast case-insensitive email lookup on login/register
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_email_trimmed_lower ON users (LOWER(TRIM(email)));

-- Resources: composite indexes matching dashboard & library filters
CREATE INDEX IF NOT EXISTS idx_resources_status_created ON resources (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_user_status_created ON resources (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_user_status_accessed ON resources (user_id, status, last_accessed_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_resources_type_status ON resources (resource_type, status);

-- Notes: fast user-scoped & resource-scoped lookups
CREATE INDEX IF NOT EXISTS idx_notes_user_created ON notes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_resource_user ON notes (resource_id, user_id);

-- Developer FAQ: fast status, technology, and user filtering
CREATE INDEX IF NOT EXISTS idx_faq_problems_status_created ON faq_problems (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_faq_problems_user_created ON faq_problems (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_faq_problems_tech_status ON faq_problems (technology, status);
CREATE INDEX IF NOT EXISTS idx_faq_solutions_problem_status ON faq_solutions (problem_id, status, helpful_count DESC);
CREATE INDEX IF NOT EXISTS idx_faq_comments_problem_created ON faq_comments (problem_id, created_at DESC);
