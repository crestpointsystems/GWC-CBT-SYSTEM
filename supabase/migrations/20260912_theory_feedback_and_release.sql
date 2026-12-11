-- ==============================================================================
-- Supabase PostgreSQL Migration: Theory Feedback & Broadsheet Enhancements
-- ==============================================================================
-- This script safely updates your existing tables to support:
--  1. Examiner / Teacher overall and question-level feedback on theory answers.
--  2. Result release state and malpractice notes.
--  3. Optimized indices for fast query lookups on teacher broadsheets and student review.
--
-- Instructions:
-- Copy and paste this script into your Supabase Dashboard -> SQL Editor and click "RUN".
-- It is completely idempotent and safe to run multiple times.
-- ==============================================================================

-- 1. Ensure theory_feedback and result control columns exist in cbt_results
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

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS malpractice_decision TEXT DEFAULT 'NONE';

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS admin_decision_notes TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS is_cancelled BOOLEAN DEFAULT false;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

-- 2. Ensure JSONB columns exist for responses and marks
ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_responses JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_marks JSONB DEFAULT '{}'::jsonb;

-- 3. Ensure numeric precision for decimal marks across tables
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
  ALTER TABLE cbt_exams ALTER COLUMN total_objective_marks TYPE NUMERIC USING total_objective_marks::numeric;
  ALTER TABLE cbt_exams ALTER COLUMN total_theory_marks TYPE NUMERIC USING total_theory_marks::numeric;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE cbt_questions ALTER COLUMN marks TYPE NUMERIC USING marks::numeric;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 4. Create performance indexes for broadsheet and student review
CREATE INDEX IF NOT EXISTS idx_cbt_results_exam_student 
ON cbt_results(exam_id, student_id);

CREATE INDEX IF NOT EXISTS idx_cbt_results_theory_marked 
ON cbt_results(exam_id, is_theory_marked);

CREATE INDEX IF NOT EXISTS idx_cbt_results_released 
ON cbt_results(exam_id, results_released);

-- 5. Documentation comments
COMMENT ON COLUMN cbt_results.theory_feedback IS 'Overall remarks, guidance, or evaluation written by the teacher for the candidate';
COMMENT ON COLUMN cbt_results.theory_marks IS 'Per-question marks breakdown, sub-part scores, and individual question feedback';
COMMENT ON COLUMN cbt_results.results_released IS 'Whether the exam result and student answer review are published to the student';
