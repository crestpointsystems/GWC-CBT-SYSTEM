-- ==============================================================================
-- Supabase SQL: Class Study Groups, Moderation Controls, Polls & Mock Exams
-- ==============================================================================
-- Run this in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- This script is completely idempotent: safe to run multiple times without data loss.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. STUDY GROUPS & CLASSROOM COLLABORATION (cbt_study_groups)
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

-- Upgrade columns if table previously existed in earlier schema versions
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
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_class_id ON cbt_study_groups(class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_type ON cbt_study_groups(type);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_creator_id ON cbt_study_groups(creator_id);

-- ------------------------------------------------------------------------------
-- 2. STUDY GROUP MESSAGES, POLLS, QUESTIONNAIRES & ANNOUNCEMENTS (cbt_group_messages)
-- ------------------------------------------------------------------------------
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

-- Upgrade columns if table existed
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
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_group_created ON cbt_group_messages(group_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_sender ON cbt_group_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_type ON cbt_group_messages(type);

-- ------------------------------------------------------------------------------
-- 3. UNREAD TRACKING & READ RECEIPTS (cbt_study_group_reads)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cbt_study_group_reads (
  user_id TEXT NOT NULL,
  group_id TEXT NOT NULL REFERENCES cbt_study_groups(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, group_id)
);

CREATE INDEX IF NOT EXISTS idx_cbt_study_group_reads_user ON cbt_study_group_reads(user_id);

-- ------------------------------------------------------------------------------
-- 4. CBT MOCK / PRACTICE EXAMS (cbt_mock_exams)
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
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS study_group_id TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS study_group_name TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS class_name TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS creator_role TEXT DEFAULT 'STUDENT';
ALTER TABLE cbt_mock_exams ADD COLUMN IF NOT EXISTS is_closed BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_study_group ON cbt_mock_exams(study_group_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_creator ON cbt_mock_exams(creator_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_class ON cbt_mock_exams(class_id);

-- ------------------------------------------------------------------------------
-- 5. CBT MOCK PRACTICE RESULTS & SCORES (cbt_mock_results)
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

CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_student ON cbt_mock_results(student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_mock_exam ON cbt_mock_results(mock_exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_submitted ON cbt_mock_results(submitted_at DESC);

-- ------------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
ALTER TABLE cbt_study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_group_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_study_group_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_results ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Allow public read-write for cbt_study_groups" ON cbt_study_groups
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public read-write for cbt_group_messages" ON cbt_group_messages
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public read-write for cbt_study_group_reads" ON cbt_study_group_reads
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public read-write for cbt_mock_exams" ON cbt_mock_exams
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public read-write for cbt_mock_results" ON cbt_mock_results
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
