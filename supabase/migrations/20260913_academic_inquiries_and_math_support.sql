-- ==============================================================================
-- Supabase SQL: Academic Inquiries & Rich Text Math Support
-- ==============================================================================
-- Clean schema definitions without hardcoded defaults or fallback tables.
-- ==============================================================================

-- 1. ACADEMIC INQUIRIES TABLE (cbt_inquiries)
CREATE TABLE IF NOT EXISTS cbt_inquiries (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT,
  class_id TEXT,
  class_name TEXT,
  subject_id TEXT,
  subject_name TEXT,
  exam_id TEXT,
  exam_title TEXT,
  question_index INTEGER,
  title TEXT NOT NULL,
  question_content TEXT NOT NULL,
  status TEXT,
  teacher_reply TEXT,
  replied_by TEXT,
  replied_by_name TEXT,
  replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_student_id ON cbt_inquiries(student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_status ON cbt_inquiries(status);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_created_at ON cbt_inquiries(created_at DESC);

-- 2. TIPTAP PROSEMIRROR JSON & KA-TEX IN QUESTIONS
ALTER TABLE cbt_questions 
ADD COLUMN IF NOT EXISTS content_json JSONB;

ALTER TABLE cbt_questions 
ADD COLUMN IF NOT EXISTS explanation_json JSONB;

-- 3. THEORY & HYBRID CONFIGURATIONS IN EXAMS
ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS exam_type TEXT;

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS total_objective_marks NUMERIC;

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS total_theory_marks NUMERIC;

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS theory_config JSONB;

ALTER TABLE cbt_exams 
ADD COLUMN IF NOT EXISTS instructions_json JSONB;

-- 4. THEORY RESPONSES, MARKING & RELEASE IN RESULTS
ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS exam_type TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS objective_score NUMERIC;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS objective_total_possible NUMERIC;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_score NUMERIC;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_total_possible NUMERIC;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_responses JSONB;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_marks JSONB;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS theory_feedback TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS results_released BOOLEAN;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS is_theory_marked BOOLEAN;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS marked_by TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS marked_at TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS malpractice_decision TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS admin_decision_notes TEXT;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS is_cancelled BOOLEAN;

ALTER TABLE cbt_results 
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

-- 5. ROW LEVEL SECURITY (RLS) FOR INQUIRIES
ALTER TABLE cbt_inquiries ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Allow public read-write for cbt_inquiries" ON cbt_inquiries
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
