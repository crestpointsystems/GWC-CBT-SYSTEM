-- ==============================================================================
-- Supabase PostgreSQL Migration: Theory & Hybrid Examination Support
-- ==============================================================================
-- This script safely extends your existing cbt_exams and cbt_results tables
-- to support:
--  1. Three Assessment Modes: Objective Only, Theory Only, and Hybrid (A + B).
--  2. Theory Question Structure: Direct questions and multi-part questions (1a, 1b...),
--     marks allocation per part, compulsory question flags, and instructions.
--  3. Student Theory Responses: Rich-text candidate essay answers and auto-save.
--  4. Teacher Broadsheet Marking: Question-by-question scoring, feedback,
--     and composite result calculation.
--
-- Instructions:
-- Copy and paste this script directly into your Supabase Dashboard -> SQL Editor
-- and click "Run". It is completely idempotent and safe to run multiple times.
-- ==============================================================================

-- 1. Extend cbt_exams table
ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS exam_type TEXT DEFAULT 'OBJECTIVE_ONLY';

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS total_objective_marks NUMERIC DEFAULT 0;

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS total_theory_marks NUMERIC DEFAULT 0;

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS theory_config JSONB DEFAULT '{"totalTheoryMarks": 0, "totalQuestionsToAnswer": 1, "questions": []}'::jsonb;

-- Ensure numeric types on cbt_exams for decimal points
DO $$ BEGIN
  ALTER TABLE cbt_exams ALTER COLUMN total_objective_marks TYPE NUMERIC USING total_objective_marks::numeric;
  ALTER TABLE cbt_exams ALTER COLUMN total_theory_marks TYPE NUMERIC USING total_theory_marks::numeric;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 2. Extend cbt_results table
ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS exam_type TEXT DEFAULT 'OBJECTIVE_ONLY';

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS objective_score NUMERIC DEFAULT 0;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS objective_total_possible NUMERIC DEFAULT 0;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_score NUMERIC DEFAULT 0;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_total_possible NUMERIC DEFAULT 0;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_responses JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_marks JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS is_theory_marked BOOLEAN DEFAULT false;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS marked_by TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS marked_at TEXT;

-- Ensure numeric types on cbt_results and cbt_questions for decimal scoring
DO $$ BEGIN
  ALTER TABLE cbt_results ALTER COLUMN score TYPE NUMERIC USING score::numeric;
  ALTER TABLE cbt_results ALTER COLUMN total_possible TYPE NUMERIC USING total_possible::numeric;
  ALTER TABLE cbt_results ALTER COLUMN objective_score TYPE NUMERIC USING objective_score::numeric;
  ALTER TABLE cbt_results ALTER COLUMN objective_total_possible TYPE NUMERIC USING objective_total_possible::numeric;
  ALTER TABLE cbt_results ALTER COLUMN theory_score TYPE NUMERIC USING theory_score::numeric;
  ALTER TABLE cbt_results ALTER COLUMN theory_total_possible TYPE NUMERIC USING theory_total_possible::numeric;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE cbt_questions ALTER COLUMN marks TYPE NUMERIC USING marks::numeric;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 3. (Optional) Helpful comments for database schema documentation
COMMENT ON COLUMN cbt_exams.exam_type IS 'Assessment structure: OBJECTIVE_ONLY, THEORY_ONLY, or HYBRID';
COMMENT ON COLUMN cbt_exams.total_objective_marks IS 'Total marks allocated to Section A (Objective)';
COMMENT ON COLUMN cbt_exams.total_theory_marks IS 'Total marks allocated to Section B (Theory)';
COMMENT ON COLUMN cbt_exams.theory_config IS 'Theory question configurations including questions, sub-parts, compulsory status, and marks breakdown';
COMMENT ON COLUMN cbt_results.theory_responses IS 'JSON map storing student responses per theory question and subpart';
COMMENT ON COLUMN cbt_results.theory_marks IS 'JSON map storing teacher awarded marks and feedback per theory question';
COMMENT ON COLUMN cbt_results.is_theory_marked IS 'True if the teacher has finalized marking of the student theory paper';

