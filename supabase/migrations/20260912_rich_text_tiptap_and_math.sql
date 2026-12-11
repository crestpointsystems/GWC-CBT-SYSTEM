-- ==============================================================================
-- Supabase PostgreSQL Migration: Tiptap Rich Text & Math Equations Support
-- ==============================================================================
-- This script updates your database schema to support storing both sanitized HTML 
-- and native ProseMirror / Tiptap JSONContent structures for questions, instructions,
-- and student theory answers (including KaTeX math expressions, tables, and formatting).
--
-- Instructions:
-- Copy and paste this script directly into your Supabase Dashboard -> SQL Editor
-- and click "RUN". It is safe and idempotent (can be run multiple times).
-- ==============================================================================

-- 1. Extend cbt_questions with structured JSONB columns for ProseMirror tree storage
ALTER TABLE cbt_questions 
ADD COLUMN IF NOT EXISTS content_json JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cbt_questions 
ADD COLUMN IF NOT EXISTS explanation_json JSONB DEFAULT '{}'::jsonb;

-- 2. Extend cbt_exams with structured instructions JSONB
ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS instructions_json JSONB DEFAULT '{}'::jsonb;

-- 3. Ensure cbt_results has full theory and feedback fields with JSONB capabilities
ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_responses JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_marks JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_feedback TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS results_released BOOLEAN DEFAULT false;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS is_theory_marked BOOLEAN DEFAULT false;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS marked_by TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS marked_at TEXT;

-- 4. Create GIN indexes for efficient JSONB querying of responses and rich content
CREATE INDEX IF NOT EXISTS idx_cbt_results_theory_responses_gin 
ON cbt_results USING gin (theory_responses);

CREATE INDEX IF NOT EXISTS idx_cbt_results_theory_marks_gin 
ON cbt_results USING gin (theory_marks);

CREATE INDEX IF NOT EXISTS idx_cbt_questions_content_json_gin 
ON cbt_questions USING gin (content_json);

-- 5. Documentation comments
COMMENT ON COLUMN cbt_questions.content_json IS 'Native Tiptap/ProseMirror JSONContent tree for teacher questions containing math and tables';
COMMENT ON COLUMN cbt_questions.explanation_json IS 'Native Tiptap/ProseMirror JSONContent tree for question solutions and explanations';
COMMENT ON COLUMN cbt_results.theory_responses IS 'Student essay answers stored as text, HTML, or structured JSON with inline/block math';
COMMENT ON COLUMN cbt_results.theory_marks IS 'Teacher grading breakdown, question marks, and question feedback';
COMMENT ON COLUMN cbt_results.theory_feedback IS 'Overall examiner feedback and performance advice for candidate';
