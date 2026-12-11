-- ==============================================================================
-- INSTITUTIONAL CBT PLATFORM: LATEST SUPABASE DATABASE UPGRADE MIGRATION
-- Migration Date: September 19, 2026
-- Script: 20260919_mock_exams_sessions_and_cbt_enhancements.sql
-- ==============================================================================
-- Run this script in your Supabase Project Dashboard:
-- 1. Log in to your Supabase Dashboard (https://supabase.com/dashboard)
-- 2. Select your Project -> Click "SQL Editor" in the left sidebar
-- 3. Click "New Query"
-- 4. Paste the entire contents of this script
-- 5. Click "Run" (or Ctrl + Enter)
--
-- Note: This script is 100% IDEMPOTENT and completely safe.
-- It uses "IF NOT EXISTS" checks across all tables, columns, constraints, and indexes.
-- Any existing data in your tables will be strictly preserved with zero data loss.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CBT MOCK EXAM ONGOING SESSIONS (Persistent In-Progress State & Recovery)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_mock_sessions (
  id TEXT PRIMARY KEY,
  mock_exam_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  responses JSONB DEFAULT '{}'::jsonb,
  time_spent NUMERIC DEFAULT 0,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_mock_sessions ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_mock_sessions ADD COLUMN IF NOT EXISTS time_spent NUMERIC DEFAULT 0;
ALTER TABLE cbt_mock_sessions ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE cbt_mock_sessions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_cbt_mock_sessions_mock_student ON cbt_mock_sessions(mock_exam_id, student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_sessions_updated ON cbt_mock_sessions(updated_at DESC);
ALTER TABLE cbt_mock_sessions DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 2. CBT MOCK & PRACTICE EXAMS UPGRADE (Educator Controls & Retake Policies)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_mock_exams (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  class_id TEXT NOT NULL,
  class_name TEXT,
  arm_id TEXT,
  study_group_id TEXT,
  study_group_name TEXT,
  creator_id TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  creator_role TEXT DEFAULT 'STUDENT',
  duration INTEGER DEFAULT 30,
  questions JSONB DEFAULT '[]'::jsonb,
  is_closed BOOLEAN DEFAULT false,
  allow_retakes BOOLEAN DEFAULT true,
  is_personal_only BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS class_name TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS study_group_id TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS study_group_name TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS creator_role TEXT DEFAULT 'STUDENT';
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS is_closed BOOLEAN DEFAULT false;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS allow_retakes BOOLEAN DEFAULT true;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS is_personal_only BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_study_group ON cbt_mock_exams(study_group_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_creator ON cbt_mock_exams(creator_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_class ON cbt_mock_exams(class_id);
ALTER TABLE cbt_mock_exams DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 3. CBT MOCK PRACTICE SUBMISSION RESULTS & GRADES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_mock_results (
  id TEXT PRIMARY KEY,
  mock_exam_id TEXT NOT NULL,
  mock_exam_title TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  class_id TEXT NOT NULL,
  study_group_id TEXT,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  admission_no TEXT,
  score NUMERIC DEFAULT 0,
  total_possible NUMERIC DEFAULT 0,
  percentage NUMERIC DEFAULT 0,
  time_spent NUMERIC DEFAULT 0,
  responses JSONB DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_mock_results ADD COLUMN IF NOT EXISTS study_group_id TEXT;
ALTER TABLE cbt_mock_results ADD COLUMN IF NOT EXISTS admission_no TEXT;
ALTER TABLE cbt_mock_results ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_mock_results ADD COLUMN IF NOT EXISTS percentage NUMERIC DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_student ON cbt_mock_results(student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_mock_exam ON cbt_mock_results(mock_exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_submitted ON cbt_mock_results(submitted_at DESC);
ALTER TABLE cbt_mock_results DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 4. CLASS CURRICULUM SUBJECT ALLOCATIONS (Class & Stream Level Configuration)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_class_subjects (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  arm_id TEXT,
  is_general BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_class_subjects ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_class_subjects ADD COLUMN IF NOT EXISTS is_general BOOLEAN DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_cbt_class_subjects_class_id ON cbt_class_subjects (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_class_subjects_subject_id ON cbt_class_subjects (subject_id);
CREATE INDEX IF NOT EXISTS idx_cbt_class_subjects_arm_id ON cbt_class_subjects (arm_id);
ALTER TABLE cbt_class_subjects DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 5. STUDY GROUPS, MODERATION, QUESTIONNAIRES & ANNOUNCEMENTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_study_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'CLASS_DEFAULT',
  class_id TEXT NOT NULL,
  class_name TEXT,
  arm_id TEXT,
  subject_id TEXT,
  subject_name TEXT,
  subjects JSONB DEFAULT '[]'::jsonb,
  teacher_id TEXT,
  teacher_name TEXT,
  creator_id TEXT NOT NULL,
  creator_name TEXT,
  group_leader_id TEXT,
  group_leader_name TEXT,
  admin_ids JSONB DEFAULT '[]'::jsonb,
  member_ids JSONB DEFAULT '[]'::jsonb,
  is_suspended BOOLEAN DEFAULT false,
  is_locked BOOLEAN DEFAULT false,
  mention_all_permission TEXT DEFAULT 'ADMINS_ONLY',
  can_create_polls TEXT DEFAULT 'ADMINS_ONLY',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'CLASS_DEFAULT';
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS class_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS subject_id TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS subject_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS subjects JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS teacher_id TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS teacher_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS creator_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS group_leader_id TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS group_leader_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS admin_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS member_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT false;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT false;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS mention_all_permission TEXT DEFAULT 'ADMINS_ONLY';
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS can_create_polls TEXT DEFAULT 'ADMINS_ONLY';

CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_class_id ON cbt_study_groups(class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_type ON cbt_study_groups(type);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_creator_id ON cbt_study_groups(creator_id);
ALTER TABLE cbt_study_groups DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS cbt_group_messages (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES cbt_study_groups(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'TEXT',
  attachment_url TEXT,
  attachment_name TEXT,
  attachment_size NUMERIC,
  youtube_id TEXT,
  reply_to JSONB,
  poll_data JSONB,
  questionnaire_data JSONB,
  targeted_member_ids JSONB DEFAULT '[]'::jsonb,
  is_confidential_target BOOLEAN DEFAULT false,
  mock_exam_id TEXT,
  mock_exam_title TEXT,
  mock_exam_duration INTEGER,
  mock_exam_question_count INTEGER,
  thinking_answers JSONB DEFAULT '[]'::jsonb,
  anonymous_answers JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS attachment_url TEXT;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS attachment_name TEXT;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS attachment_size NUMERIC;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS youtube_id TEXT;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS reply_to JSONB;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS poll_data JSONB;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS questionnaire_data JSONB;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS targeted_member_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS is_confidential_target BOOLEAN DEFAULT false;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_id TEXT;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_title TEXT;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_duration INTEGER;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_question_count INTEGER;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS thinking_answers JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS anonymous_answers JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_group_created ON cbt_group_messages(group_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_sender ON cbt_group_messages(sender_id);
ALTER TABLE cbt_group_messages DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS cbt_study_group_reads (
  group_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

ALTER TABLE cbt_study_group_reads DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 6. SYSTEM NOTIFICATIONS & AI CHAT ASSISTANT LOGS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_notifications (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  read_by JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_notifications ADD COLUMN IF NOT EXISTS target_id TEXT;
ALTER TABLE cbt_notifications ADD COLUMN IF NOT EXISTS read_by JSONB DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS idx_cbt_notifications_created ON cbt_notifications(created_at DESC);
ALTER TABLE cbt_notifications DISABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS cbt_ai_chat_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cbt_ai_chat_user ON cbt_ai_chat_history(user_id, created_at ASC);
ALTER TABLE cbt_ai_chat_history DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 7. CORE CBT TABLES COLUMN CONSISTENCY (Stream/Arm, Theory Marking & Malpractice)
-- ------------------------------------------------------------------------------
-- Assignments
ALTER TABLE cbt_assignments ADD COLUMN IF NOT EXISTS arm_id TEXT;

-- Exams
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS exam_type TEXT DEFAULT 'OBJECTIVE_ONLY';
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS total_objective_marks NUMERIC DEFAULT 0;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS total_theory_marks NUMERIC DEFAULT 0;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS theory_config JSONB DEFAULT '{"totalTheoryMarks": 0, "totalQuestionsToAnswer": 1, "questions": []}'::jsonb;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS tokens JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT false;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS results_released BOOLEAN DEFAULT false;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS release_results_immediately BOOLEAN DEFAULT false;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS allow_review_missed_answers BOOLEAN DEFAULT true;

-- Results
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS exam_type TEXT DEFAULT 'OBJECTIVE_ONLY';
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS objective_score NUMERIC DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS objective_total_possible NUMERIC DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_score NUMERIC DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_total_possible NUMERIC DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_marks JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_general_feedback TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_marked_at TIMESTAMPTZ;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_marked_by TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS theory_marked_by_name TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS answers JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS violations INTEGER DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS violation_logs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS malpractice_decision VARCHAR(50) DEFAULT 'NONE';
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS admin_decision_notes TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS time_spent INTEGER DEFAULT 0;

-- Users
ALTER TABLE cbt_users ADD COLUMN IF NOT EXISTS parent_phone TEXT;

-- ------------------------------------------------------------------------------
-- 8. ENSURE RLS IS UNRESTRICTED FOR PLATFORM SERVICE CALLS
-- ------------------------------------------------------------------------------
ALTER TABLE cbt_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_school_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_classes DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_arms DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_questions DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_tokens DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_audit_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_class_subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_study_group_reads DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_class_monitors DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_study_groups DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_group_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_ai_chat_history DISABLE ROW LEVEL SECURITY;
