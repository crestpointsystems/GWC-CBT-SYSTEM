-- ============================================================================
-- INSTITUTIONAL CBT PLATFORM - COMPLETE SUPABASE INITIALIZATION SCRIPT
-- ============================================================================
-- Covers all 22 application tables, columns, indexes, live invigilation
-- telemetry, theory/hybrid exams, rich-text/KaTeX JSONB fields, mock exams,
-- study groups, inquiries, notifications, AI chat logs, and starter seeds.
--
-- How to run:
-- 1. Open your Supabase Project -> SQL Editor -> New Query
-- 2. Paste this entire file and click "Run"
--
-- Safe & 100% Idempotent:
-- - Can be executed on a brand-new empty Supabase project OR an existing one.
-- - Uses IF NOT EXISTS and ON CONFLICT DO NOTHING to preserve existing data.
-- ============================================================================

-- ============================================================================
-- 1. CORE INSTITUTIONAL & ACADEMIC TABLES
-- ============================================================================

-- 1.1 User Accounts (Admins, Teachers, Students)
CREATE TABLE IF NOT EXISTS public.cbt_users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  other_name TEXT,
  email TEXT,
  phone TEXT,
  parent_phone TEXT,
  admission_no TEXT,
  class_id TEXT,
  arm_id TEXT,
  status BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1.2 School Settings & Global Examination Config
CREATE TABLE IF NOT EXISTS public.cbt_school_settings (
  id TEXT PRIMARY KEY DEFAULT 'primary',
  school_name TEXT NOT NULL,
  school_logo TEXT,
  current_session TEXT,
  current_term TEXT,
  address TEXT,
  pass_mark NUMERIC DEFAULT 50,
  allow_scientific_calc BOOLEAN DEFAULT false,
  release_results_immediately BOOLEAN DEFAULT true,
  allow_review_missed_answers BOOLEAN DEFAULT true,
  exam_activation_password TEXT DEFAULT 'admin123'
);

-- 1.3 Academic Classes
CREATE TABLE IF NOT EXISTS public.cbt_classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

-- 1.4 Academic Subjects
CREATE TABLE IF NOT EXISTS public.cbt_subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT
);

-- 1.5 Arms / Branches / Streams
CREATE TABLE IF NOT EXISTS public.cbt_arms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

-- 1.6 Teacher Class-Subject Assignments
CREATE TABLE IF NOT EXISTS public.cbt_assignments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  arm_id TEXT,
  subject_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL
);

-- 1.7 Class Curriculum Subject Allocations (School -> Class -> Stream -> Subject)
CREATE TABLE IF NOT EXISTS public.cbt_class_subjects (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  arm_id TEXT,
  is_general BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. QUESTION BANK, EXAMS, TOKENS & RESULTS (WITH LIVE INVIGILATION)
-- ============================================================================

-- 2.1 Question Bank (Rich Text, KaTeX Math, Options, Difficulty & Explanations)
CREATE TABLE IF NOT EXISTS public.cbt_questions (
  id TEXT PRIMARY KEY,
  subject_id TEXT,
  class_id TEXT,
  term TEXT,
  session TEXT,
  type TEXT DEFAULT 'MULTIPLE_CHOICE',
  content TEXT,
  content_json JSONB DEFAULT '{}'::jsonb,
  option_a TEXT,
  option_b TEXT,
  option_c TEXT,
  option_d TEXT,
  correct_answer TEXT,
  explanation TEXT,
  explanation_json JSONB DEFAULT '{}'::jsonb,
  marks NUMERIC DEFAULT 1,
  difficulty TEXT DEFAULT 'Medium',
  topic TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.2 Scheduled Examinations (Objective, Theory & Hybrid)
CREATE TABLE IF NOT EXISTS public.cbt_exams (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject_id TEXT,
  class_id TEXT,
  arm_id TEXT,
  teacher_id TEXT,
  duration INTEGER DEFAULT 30,
  start_time TEXT,
  end_time TEXT,
  shuffle_questions BOOLEAN DEFAULT false,
  shuffle_options BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT false,
  is_completed BOOLEAN DEFAULT false,
  results_released BOOLEAN DEFAULT false,
  release_results_immediately BOOLEAN DEFAULT false,
  allow_review_missed_answers BOOLEAN DEFAULT true,
  enforce_full_screen BOOLEAN DEFAULT false,
  allow_calculator TEXT DEFAULT 'none',
  pass_mark NUMERIC DEFAULT 50,
  instructions TEXT,
  instructions_json JSONB DEFAULT '{}'::jsonb,
  question_ids JSONB DEFAULT '[]'::jsonb,
  exam_type TEXT DEFAULT 'OBJECTIVE_ONLY',
  total_objective_marks NUMERIC DEFAULT 0,
  total_theory_marks NUMERIC DEFAULT 0,
  theory_config JSONB DEFAULT '{"totalTheoryMarks": 0, "totalQuestionsToAnswer": 1, "questions": []}'::jsonb,
  tokens JSONB DEFAULT '[]'::jsonb,
  term TEXT,
  session TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.3 Exam Access Tokens
CREATE TABLE IF NOT EXISTS public.cbt_tokens (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES public.cbt_exams(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  status TEXT DEFAULT 'unused',
  used_by TEXT,
  used_at TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.4 Candidate Examination Results, Theory Marking, Malpractice & Live Invigilation
CREATE TABLE IF NOT EXISTS public.cbt_results (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  exam_id TEXT NOT NULL,
  subject_id TEXT,
  class_id TEXT,
  arm_id TEXT,
  term TEXT,
  session TEXT,
  started_at TEXT,
  submitted_at TEXT,
  time_spent INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress',
  score NUMERIC DEFAULT 0,
  total_possible NUMERIC DEFAULT 0,
  exam_type TEXT DEFAULT 'OBJECTIVE_ONLY',
  objective_score NUMERIC DEFAULT 0,
  objective_total_possible NUMERIC DEFAULT 0,
  theory_score NUMERIC DEFAULT 0,
  theory_total_possible NUMERIC DEFAULT 0,
  responses JSONB DEFAULT '{}'::jsonb,
  answers JSONB DEFAULT '{}'::jsonb,
  theory_responses JSONB DEFAULT '{}'::jsonb,
  theory_marks JSONB DEFAULT '{}'::jsonb,
  theory_feedback TEXT,
  theory_general_feedback TEXT,
  is_theory_marked BOOLEAN DEFAULT false,
  marked_by TEXT,
  marked_at TEXT,
  theory_marked_by TEXT,
  theory_marked_by_name TEXT,
  theory_marked_at TIMESTAMPTZ,
  violations INTEGER DEFAULT 0,
  violation_logs JSONB DEFAULT '[]'::jsonb,
  malpractice_decision VARCHAR(50) DEFAULT 'NONE',
  admin_decision_notes TEXT,
  results_released BOOLEAN DEFAULT false,
  is_cancelled BOOLEAN DEFAULT false,
  cancellation_reason TEXT,
  -- Live Invigilation Telemetry & Proctor Controls
  last_heartbeat_at TIMESTAMPTZ,
  extra_time_seconds INTEGER NOT NULL DEFAULT 0,
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  pause_reason TEXT,
  proctor_message TEXT,
  proctor_message_at TIMESTAMPTZ,
  answered_count INTEGER NOT NULL DEFAULT 0
);

-- 2.5 System Audit Logs
CREATE TABLE IF NOT EXISTS public.cbt_audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  username TEXT,
  role TEXT,
  action TEXT NOT NULL,
  details TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 3. ACADEMIC INQUIRIES, STUDY GROUPS, MOCK EXAMS & NOTIFICATIONS
-- ============================================================================

-- 3.1 Student Academic Inquiries & Teacher Help Desk
CREATE TABLE IF NOT EXISTS public.cbt_inquiries (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  class_id TEXT,
  class_name TEXT,
  subject_id TEXT,
  subject_name TEXT,
  topic TEXT,
  assigned_teacher_id TEXT,
  assigned_teacher_name TEXT,
  exam_id TEXT,
  exam_title TEXT,
  question_index INTEGER,
  title TEXT NOT NULL,
  question_content TEXT NOT NULL,
  status TEXT DEFAULT 'PENDING',
  teacher_reply TEXT,
  replied_by TEXT,
  replied_by_name TEXT,
  replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.2 Class Student Monitors
CREATE TABLE IF NOT EXISTS public.cbt_class_monitors (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT,
  assigned_by TEXT,
  permissions JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.3 Class & Subject Study Groups
CREATE TABLE IF NOT EXISTS public.cbt_study_groups (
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

-- 3.4 Study Group Messages, Polls, Questionnaires & Mock Links
CREATE TABLE IF NOT EXISTS public.cbt_group_messages (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES public.cbt_study_groups(id) ON DELETE CASCADE,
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

-- 3.5 Study Group Read Receipts
CREATE TABLE IF NOT EXISTS public.cbt_study_group_reads (
  user_id TEXT NOT NULL,
  group_id TEXT NOT NULL REFERENCES public.cbt_study_groups(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, group_id)
);

-- 3.6 Mock / Practice Exams
CREATE TABLE IF NOT EXISTS public.cbt_mock_exams (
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

-- 3.7 Mock Exam Practice Results
CREATE TABLE IF NOT EXISTS public.cbt_mock_results (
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

-- 3.8 Mock Exam Ongoing Sessions (Auto-Save & Crash Recovery)
CREATE TABLE IF NOT EXISTS public.cbt_mock_sessions (
  id TEXT PRIMARY KEY,
  mock_exam_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  responses JSONB DEFAULT '{}'::jsonb,
  time_spent NUMERIC DEFAULT 0,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.9 Institutional Announcements & Notifications
CREATE TABLE IF NOT EXISTS public.cbt_notifications (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_type TEXT DEFAULT 'ALL',
  target_id TEXT,
  read_by JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3.10 AI Study Assistant Chat History
CREATE TABLE IF NOT EXISTS public.cbt_ai_chat_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 4. IDEMPOTENT COLUMN & TYPE UPGRADES (SAFE FOR EXISTING DATABASES)
-- ============================================================================

-- Users
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS other_name TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS parent_phone TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS admission_no TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS class_id TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_users ADD COLUMN IF NOT EXISTS status BOOLEAN DEFAULT true;

-- School Settings
ALTER TABLE public.cbt_school_settings ADD COLUMN IF NOT EXISTS exam_activation_password TEXT DEFAULT 'admin123';
ALTER TABLE public.cbt_school_settings ADD COLUMN IF NOT EXISTS release_results_immediately BOOLEAN DEFAULT true;
ALTER TABLE public.cbt_school_settings ADD COLUMN IF NOT EXISTS allow_review_missed_answers BOOLEAN DEFAULT true;
ALTER TABLE public.cbt_school_settings ADD COLUMN IF NOT EXISTS allow_scientific_calc BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_school_settings ADD COLUMN IF NOT EXISTS pass_mark NUMERIC DEFAULT 50;

-- Assignments & Class Subjects
ALTER TABLE public.cbt_assignments ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_class_subjects ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_class_subjects ADD COLUMN IF NOT EXISTS is_general BOOLEAN DEFAULT true;

-- Questions
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS content_json JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS explanation_json JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS topic TEXT;

-- Exams
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS exam_type TEXT DEFAULT 'OBJECTIVE_ONLY';
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS total_objective_marks NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS total_theory_marks NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS theory_config JSONB DEFAULT '{"totalTheoryMarks": 0, "totalQuestionsToAnswer": 1, "questions": []}'::jsonb;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS instructions_json JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS tokens JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS results_released BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS release_results_immediately BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS allow_review_missed_answers BOOLEAN DEFAULT true;

-- Results (Theory, Malpractice & Live Invigilation)
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS started_at TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS submitted_at TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS time_spent INTEGER DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS exam_type TEXT DEFAULT 'OBJECTIVE_ONLY';
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS objective_score NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS objective_total_possible NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_score NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_total_possible NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS answers JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_marks JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_feedback TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_general_feedback TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS is_theory_marked BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS marked_by TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS marked_at TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_marked_by TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_marked_by_name TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS theory_marked_at TIMESTAMPTZ;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS violations INTEGER DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS violation_logs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS malpractice_decision VARCHAR(50) DEFAULT 'NONE';
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS admin_decision_notes TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS results_released BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS is_cancelled BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS last_heartbeat_at TIMESTAMPTZ;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS extra_time_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS is_paused BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS pause_reason TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS proctor_message TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS proctor_message_at TIMESTAMPTZ;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS answered_count INTEGER NOT NULL DEFAULT 0;

-- Study Groups
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'CLASS_DEFAULT';
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS class_name TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS subject_id TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS subject_name TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS subjects JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS teacher_id TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS teacher_name TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS creator_name TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS group_leader_id TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS group_leader_name TEXT;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS admin_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS member_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS mention_all_permission TEXT DEFAULT 'ADMINS_ONLY';
ALTER TABLE public.cbt_study_groups ADD COLUMN IF NOT EXISTS can_create_polls TEXT DEFAULT 'ADMINS_ONLY';

-- Group Messages
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS attachment_url TEXT;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS attachment_name TEXT;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS attachment_size NUMERIC;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS youtube_id TEXT;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS reply_to JSONB;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS poll_data JSONB;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS questionnaire_data JSONB;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS targeted_member_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS is_confidential_target BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_id TEXT;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_title TEXT;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_duration INTEGER;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS mock_exam_question_count INTEGER;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS thinking_answers JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_group_messages ADD COLUMN IF NOT EXISTS anonymous_answers JSONB DEFAULT '[]'::jsonb;

-- Mock Exams, Results & Sessions
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS class_name TEXT;
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS study_group_id TEXT;
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS study_group_name TEXT;
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS creator_role TEXT DEFAULT 'STUDENT';
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS is_closed BOOLEAN DEFAULT false;
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS allow_retakes BOOLEAN DEFAULT true;
ALTER TABLE public.cbt_mock_exams ADD COLUMN IF NOT EXISTS is_personal_only BOOLEAN DEFAULT false;

ALTER TABLE public.cbt_mock_results ADD COLUMN IF NOT EXISTS study_group_id TEXT;
ALTER TABLE public.cbt_mock_results ADD COLUMN IF NOT EXISTS admission_no TEXT;
ALTER TABLE public.cbt_mock_results ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_mock_results ADD COLUMN IF NOT EXISTS percentage NUMERIC DEFAULT 0;

ALTER TABLE public.cbt_mock_sessions ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.cbt_mock_sessions ADD COLUMN IF NOT EXISTS time_spent NUMERIC DEFAULT 0;
ALTER TABLE public.cbt_mock_sessions ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.cbt_mock_sessions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Notifications & Inquiries
ALTER TABLE public.cbt_notifications ADD COLUMN IF NOT EXISTS target_id TEXT;
ALTER TABLE public.cbt_notifications ADD COLUMN IF NOT EXISTS read_by JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.cbt_inquiries ADD COLUMN IF NOT EXISTS topic TEXT;
ALTER TABLE public.cbt_inquiries ADD COLUMN IF NOT EXISTS assigned_teacher_id TEXT;
ALTER TABLE public.cbt_inquiries ADD COLUMN IF NOT EXISTS assigned_teacher_name TEXT;

-- Ensure nullable/numeric compatibility for multi-subject groups and decimal marks
DO $$ BEGIN
  ALTER TABLE public.cbt_study_groups ALTER COLUMN subject_id DROP NOT NULL;
  ALTER TABLE public.cbt_study_groups ALTER COLUMN group_leader_id DROP NOT NULL;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.cbt_results ALTER COLUMN score TYPE NUMERIC USING score::numeric;
  ALTER TABLE public.cbt_results ALTER COLUMN total_possible TYPE NUMERIC USING total_possible::numeric;
  ALTER TABLE public.cbt_results ALTER COLUMN objective_score TYPE NUMERIC USING objective_score::numeric;
  ALTER TABLE public.cbt_results ALTER COLUMN objective_total_possible TYPE NUMERIC USING objective_total_possible::numeric;
  ALTER TABLE public.cbt_results ALTER COLUMN theory_score TYPE NUMERIC USING theory_score::numeric;
  ALTER TABLE public.cbt_results ALTER COLUMN theory_total_possible TYPE NUMERIC USING theory_total_possible::numeric;
  ALTER TABLE public.cbt_exams ALTER COLUMN total_objective_marks TYPE NUMERIC USING total_objective_marks::numeric;
  ALTER TABLE public.cbt_exams ALTER COLUMN total_theory_marks TYPE NUMERIC USING total_theory_marks::numeric;
  ALTER TABLE public.cbt_questions ALTER COLUMN marks TYPE NUMERIC USING marks::numeric;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- ============================================================================
-- 5. PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_cbt_users_role ON public.cbt_users (role);
CREATE INDEX IF NOT EXISTS idx_cbt_users_class_arm ON public.cbt_users (class_id, arm_id);
CREATE INDEX IF NOT EXISTS idx_cbt_users_admission_no ON public.cbt_users (admission_no);

CREATE INDEX IF NOT EXISTS idx_cbt_questions_subject_class ON public.cbt_questions (subject_id, class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_questions_content_json_gin ON public.cbt_questions USING gin (content_json);

CREATE INDEX IF NOT EXISTS idx_cbt_exams_class_subject ON public.cbt_exams (class_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_cbt_exams_teacher ON public.cbt_exams (teacher_id);

CREATE INDEX IF NOT EXISTS idx_cbt_tokens_exam_id ON public.cbt_tokens (exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_token ON public.cbt_tokens (token);
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_status ON public.cbt_tokens (status);

CREATE INDEX IF NOT EXISTS idx_cbt_results_exam_student ON public.cbt_results (exam_id, student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_results_exam_status ON public.cbt_results (exam_id, status);
CREATE INDEX IF NOT EXISTS idx_cbt_results_heartbeat ON public.cbt_results (exam_id, last_heartbeat_at DESC);
CREATE INDEX IF NOT EXISTS idx_cbt_results_theory_marked ON public.cbt_results (exam_id, is_theory_marked);
CREATE INDEX IF NOT EXISTS idx_cbt_results_released ON public.cbt_results (exam_id, results_released);
CREATE INDEX IF NOT EXISTS idx_cbt_results_theory_responses_gin ON public.cbt_results USING gin (theory_responses);
CREATE INDEX IF NOT EXISTS idx_cbt_results_theory_marks_gin ON public.cbt_results USING gin (theory_marks);

CREATE INDEX IF NOT EXISTS idx_cbt_class_subjects_class_id ON public.cbt_class_subjects (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_class_subjects_subject_id ON public.cbt_class_subjects (subject_id);
CREATE INDEX IF NOT EXISTS idx_cbt_class_subjects_arm_id ON public.cbt_class_subjects (arm_id);

CREATE INDEX IF NOT EXISTS idx_cbt_audit_logs_created ON public.cbt_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_student ON public.cbt_inquiries (student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_teacher ON public.cbt_inquiries (assigned_teacher_id);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_status ON public.cbt_inquiries (status);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_created ON public.cbt_inquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cbt_class_monitors_class ON public.cbt_class_monitors (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_class_monitors_student ON public.cbt_class_monitors (student_id);

CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_class ON public.cbt_study_groups (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_subject ON public.cbt_study_groups (subject_id);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_type ON public.cbt_study_groups (type);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_creator ON public.cbt_study_groups (creator_id);

CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_group_created ON public.cbt_group_messages (group_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_sender ON public.cbt_group_messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_type ON public.cbt_group_messages (type);

CREATE INDEX IF NOT EXISTS idx_cbt_study_group_reads_user ON public.cbt_study_group_reads (user_id);

CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_class ON public.cbt_mock_exams (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_subject ON public.cbt_mock_exams (subject_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_study_group ON public.cbt_mock_exams (study_group_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_creator ON public.cbt_mock_exams (creator_id);

CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_mock_exam ON public.cbt_mock_results (mock_exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_student ON public.cbt_mock_results (student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_submitted ON public.cbt_mock_results (submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_cbt_mock_sessions_mock_student ON public.cbt_mock_sessions (mock_exam_id, student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_sessions_updated ON public.cbt_mock_sessions (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_cbt_notifications_target ON public.cbt_notifications (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_cbt_notifications_created ON public.cbt_notifications (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cbt_ai_chat_user ON public.cbt_ai_chat_history (user_id, created_at ASC);

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) CONFIGURATION FOR SERVER ACCESS
-- ============================================================================
-- Keep SUPABASE_SERVICE_ROLE_KEY strictly on the backend (never expose via VITE_*).
ALTER TABLE public.cbt_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_school_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_classes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_arms DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_questions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_tokens DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_audit_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_class_subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_class_monitors DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_study_groups DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_group_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_study_group_reads DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_mock_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_mock_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_mock_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_ai_chat_history DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 7. INITIAL SEED DATA (SKIPPED AUTOMATICALLY IF RECORDS ALREADY EXIST)
-- ============================================================================
-- Default school settings row
INSERT INTO public.cbt_school_settings (
  id, school_name, current_session, current_term, pass_mark,
  allow_scientific_calc, release_results_immediately, allow_review_missed_answers
)
VALUES (
  'primary', 'CBT School System', '2025/2026', '1st Term', 50,
  true, true, true
)
ON CONFLICT (id) DO NOTHING;

-- Default starter accounts (change passwords immediately after first login)
-- Password for all three starter accounts is their role + '123' (admin123, teacher123, student123)
INSERT INTO public.cbt_users (id, username, password, role, first_name, last_name, status)
VALUES
  ('u-admin-1', 'admin', 'e2837f9b59abd10d520e43d6cc8a6dbd50e6d9d51cb9b51fcb62ddd2c959ebccdb019ac50d5b383e90552266f4b7ecacafb32eaf1463fab573718dd5ea6cb573', 'ADMIN', 'System', 'Administrator', true),
  ('u-teacher-1', 'teacher', '7b9bc723b1f04cfc2b7c884af55df7e2e110afdb070fbac7c9903f665a4f292583a2b3909cf5a74072a355200880beea57b182d6eafd76a40559bbf39d5cb32f', 'TEACHER', 'John', 'Doe', true),
  ('u-student-1', 'student', 'c40cc95bca625aad92308b8ce13c1e694fddabe0a153363af76acf3a087fd9df5358a7bedb0ac96f9cea17a66f6908813ececba9315109cb6f6e6d03b9ce9525', 'STUDENT', 'Alex', 'Smith', true)
ON CONFLICT DO NOTHING;
