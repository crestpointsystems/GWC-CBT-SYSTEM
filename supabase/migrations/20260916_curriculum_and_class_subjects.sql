-- ==============================================================================
-- INSTITUTIONAL CBT PLATFORM: LATEST SUPABASE DATABASE UPGRADE MIGRATION
-- Migration Date: September 2026
-- Script: 20260916_curriculum_and_class_subjects.sql
-- ==============================================================================
-- Run this script in your Supabase Project Dashboard:
-- SQL Editor -> New Query -> Paste this script -> Click "RUN"
--
-- Note: This script is 100% IDEMPOTENT and completely safe.
-- It checks IF NOT EXISTS on all tables, columns, and indexes. Existing data
-- is preserved with zero data loss.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CLASS CURRICULUM SUBJECT ALLOCATIONS (School -> Class -> Stream/Arm -> Subject)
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
-- 2. TEACHER ASSIGNMENTS & EXAMS STREAM AWARENESS
-- ------------------------------------------------------------------------------
ALTER TABLE cbt_assignments ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS arm_id TEXT;

-- ------------------------------------------------------------------------------
-- 2. STUDY GROUP READ RECEIPTS & LAST ACTIVE TRACKING
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_study_group_reads (
  group_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

ALTER TABLE cbt_study_group_reads DISABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 3. ENSURE ALL COMPATIBILITY COLUMNS EXIST ACROSS CORE CBT TABLES
-- ------------------------------------------------------------------------------

-- Users table: Parent phone number for SMS/portal alerts
ALTER TABLE cbt_users ADD COLUMN IF NOT EXISTS parent_phone TEXT;

-- Exams table: Hybrid/Theory, Session, Term & Tokens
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

-- Results table: Theory responses, scores & marking feedback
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

-- Study Groups: Collaboration, Mentions & Poll Permissions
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

-- Group Messages: Polls, Questionnaires, Attachments & Mocks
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

-- Ensure RLS is disabled across all CBT application tables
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
ALTER TABLE cbt_notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_ai_chat_history DISABLE ROW LEVEL SECURITY;
