-- ============================================================================
-- INSTITUTIONAL CBT PLATFORM - COMPLETE SUPABASE POSTGRESQL SCHEMA MIGRATION
-- Run this script in your Supabase Project SQL Editor (SQL Editor > New Query)
-- ============================================================================

-- 1. User Accounts
CREATE TABLE IF NOT EXISTS cbt_users (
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

-- 2. School Settings & Configurations
CREATE TABLE IF NOT EXISTS cbt_school_settings (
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

-- 3. Academic Classes
CREATE TABLE IF NOT EXISTS cbt_classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

-- 4. Academic Subjects
CREATE TABLE IF NOT EXISTS cbt_subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT
);

-- 5. Arms / Branches / Streams
CREATE TABLE IF NOT EXISTS cbt_arms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

-- 6. Question Bank (Rich text formulas, options, explanations, difficulty)
CREATE TABLE IF NOT EXISTS cbt_questions (
  id TEXT PRIMARY KEY,
  subject_id TEXT,
  class_id TEXT,
  term TEXT,
  session TEXT,
  type TEXT DEFAULT 'MULTIPLE_CHOICE',
  content TEXT,
  option_a TEXT,
  option_b TEXT,
  option_c TEXT,
  option_d TEXT,
  correct_answer TEXT,
  explanation TEXT,
  marks NUMERIC DEFAULT 1,
  difficulty TEXT DEFAULT 'Medium',
  topic TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Scheduled Examinations
CREATE TABLE IF NOT EXISTS cbt_exams (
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
  question_ids JSONB DEFAULT '[]'::jsonb,
  tokens JSONB DEFAULT '[]'::jsonb,
  term TEXT,
  session TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Candidate Examination Results
CREATE TABLE IF NOT EXISTS cbt_results (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  exam_id TEXT NOT NULL,
  subject_id TEXT,
  class_id TEXT,
  arm_id TEXT,
  score NUMERIC DEFAULT 0,
  total_possible NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'in_progress',
  started_at TEXT,
  submitted_at TEXT,
  time_spent INTEGER DEFAULT 0,
  responses JSONB DEFAULT '{}'::jsonb,
  answers JSONB DEFAULT '{}'::jsonb,
  term TEXT,
  session TEXT,
  violations INTEGER DEFAULT 0,
  violation_logs JSONB DEFAULT '[]'::jsonb,
  malpractice_decision VARCHAR(50) DEFAULT 'NONE',
  admin_decision_notes TEXT,
  results_released BOOLEAN DEFAULT false
);

-- 9. System Audit Logs
CREATE TABLE IF NOT EXISTS cbt_audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  username TEXT,
  role TEXT,
  action TEXT NOT NULL,
  details TEXT,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Teacher Class-Subject Assignments
CREATE TABLE IF NOT EXISTS cbt_assignments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  arm_id TEXT,
  subject_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL
);

-- 10b. Class Curriculum Subject Allocations (School -> Class -> Stream -> Subject)
CREATE TABLE IF NOT EXISTS cbt_class_subjects (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  arm_id TEXT,
  is_general BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Exam Access Tokens
CREATE TABLE IF NOT EXISTS cbt_tokens (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES cbt_exams(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  status TEXT DEFAULT 'unused',
  used_by TEXT,
  used_at TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Student Academic Inquiries & Teacher Help Desk
CREATE TABLE IF NOT EXISTS cbt_inquiries (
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

-- 13. Class Student Monitors (Discipline & Study Group Admins)
CREATE TABLE IF NOT EXISTS cbt_class_monitors (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT,
  assigned_by TEXT,
  permissions JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Class & Subject Study Groups (Discord/Slack-style Collaboration)
CREATE TABLE IF NOT EXISTS cbt_study_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'CLASS_DEFAULT',
  class_id TEXT NOT NULL,
  class_name TEXT,
  arm_id TEXT,
  subject_id TEXT NOT NULL,
  subject_name TEXT,
  teacher_id TEXT,
  teacher_name TEXT,
  creator_id TEXT NOT NULL,
  creator_name TEXT,
  group_leader_id TEXT NOT NULL,
  group_leader_name TEXT,
  admin_ids JSONB DEFAULT '[]'::jsonb,
  member_ids JSONB DEFAULT '[]'::jsonb,
  is_suspended BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Study Group Messages (Rich Text, Files, Links, Thinking & Anonymous Prompts)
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
  thinking_answers JSONB DEFAULT '[]'::jsonb,
  anonymous_answers JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15b. Study Group Read Receipts
CREATE TABLE IF NOT EXISTS cbt_study_group_reads (
  group_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

-- 16. Student AI & Teacher Mock Practice Exams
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

-- 17. Mock CBT Exam Practice Results & Performance Review
CREATE TABLE IF NOT EXISTS cbt_mock_results (
  id TEXT PRIMARY KEY,
  mock_exam_id TEXT NOT NULL REFERENCES cbt_mock_exams(id) ON DELETE CASCADE,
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
  time_spent INTEGER DEFAULT 0,
  responses JSONB DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. Institutional Announcements & Notifications
CREATE TABLE IF NOT EXISTS cbt_notifications (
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

-- 19. Gemini AI Study Helper Chat Logs
CREATE TABLE IF NOT EXISTS cbt_ai_chat_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- IDEMPOTENT COLUMN ADDITIONS (SAFE FOR EXISTING DATABASES)
-- ============================================================================
ALTER TABLE cbt_school_settings ADD COLUMN IF NOT EXISTS exam_activation_password TEXT DEFAULT 'admin123';
ALTER TABLE cbt_school_settings ADD COLUMN IF NOT EXISTS release_results_immediately BOOLEAN DEFAULT true;
ALTER TABLE cbt_school_settings ADD COLUMN IF NOT EXISTS allow_review_missed_answers BOOLEAN DEFAULT true;
ALTER TABLE cbt_school_settings ADD COLUMN IF NOT EXISTS allow_scientific_calc BOOLEAN DEFAULT false;
ALTER TABLE cbt_school_settings ADD COLUMN IF NOT EXISTS pass_mark NUMERIC DEFAULT 50;

ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS results_released BOOLEAN DEFAULT false;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS release_results_immediately BOOLEAN DEFAULT false;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS allow_review_missed_answers BOOLEAN DEFAULT true;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT false;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS tokens JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS term TEXT;

ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS results_released BOOLEAN DEFAULT false;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS answers JSONB DEFAULT '{}'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS violations INTEGER DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS violation_logs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS malpractice_decision VARCHAR(50) DEFAULT 'NONE';
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS admin_decision_notes TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS time_spent INTEGER DEFAULT 0;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS term TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS started_at TEXT;
ALTER TABLE cbt_results ADD COLUMN IF NOT EXISTS submitted_at TEXT;

ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT false;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS arm_id TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS class_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS subject_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS teacher_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS creator_name TEXT;
ALTER TABLE cbt_study_groups ADD COLUMN IF NOT EXISTS group_leader_name TEXT;

ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS thinking_answers JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_group_messages ADD COLUMN IF NOT EXISTS anonymous_answers JSONB DEFAULT '[]'::jsonb;

-- ============================================================================
-- INDEXES FOR MAXIMUM QUERY SPEED & OPTIMAL PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_exam_id ON cbt_tokens (exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_token ON cbt_tokens (token);
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_status ON cbt_tokens (status);

CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_student ON cbt_inquiries (student_id);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_teacher ON cbt_inquiries (assigned_teacher_id);
CREATE INDEX IF NOT EXISTS idx_cbt_inquiries_status ON cbt_inquiries (status);

CREATE INDEX IF NOT EXISTS idx_cbt_class_monitors_class ON cbt_class_monitors (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_class_monitors_student ON cbt_class_monitors (student_id);

CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_class ON cbt_study_groups (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_study_groups_subject ON cbt_study_groups (subject_id);

CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_group ON cbt_group_messages (group_id);
CREATE INDEX IF NOT EXISTS idx_cbt_group_messages_created ON cbt_group_messages (created_at);

CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_class ON cbt_mock_exams (class_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_subject ON cbt_mock_exams (subject_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_exams_creator ON cbt_mock_exams (creator_id);

CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_exam ON cbt_mock_results (mock_exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_mock_results_student ON cbt_mock_results (student_id);

CREATE INDEX IF NOT EXISTS idx_cbt_notifications_target ON cbt_notifications (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_cbt_ai_chat_user ON cbt_ai_chat_history (user_id);

-- ============================================================================
-- DISABLE ROW LEVEL SECURITY (RLS) FOR RELIABLE APPLICATION SERVER ACCESS
-- ============================================================================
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
ALTER TABLE cbt_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_class_monitors DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_study_groups DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_group_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_mock_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_ai_chat_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_class_subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE cbt_study_group_reads DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SEED INITIAL SYSTEM DEFAULTS
-- ============================================================================
INSERT INTO cbt_school_settings (id, school_name, current_session, current_term, pass_mark, allow_scientific_calc, release_results_immediately)
VALUES ('primary', 'Apex International College', '2025/2026', '1st Term', 50, true, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO cbt_users (id, username, password, role, first_name, last_name, status)
VALUES 
  ('u-admin-1', 'admin', 'e2837f9b59abd10d520e43d6cc8a6dbd50e6d9d51cb9b51fcb62ddd2c959ebccdb019ac50d5b383e90552266f4b7ecacafb32eaf1463fab573718dd5ea6cb573', 'ADMIN', 'System', 'Administrator', true),
  ('u-teacher-1', 'teacher', '7b9bc723b1f04cfc2b7c884af55df7e2e110afdb070fbac7c9903f665a4f292583a2b3909cf5a74072a355200880beea57b182d6eafd76a40559bbf39d5cb32f', 'TEACHER', 'John', 'Doe', true),
  ('u-student-1', 'student', 'c40cc95bca625aad92308b8ce13c1e694fddabe0a153363af76acf3a087fd9df5358a7bedb0ac96f9cea17a66f6908813ececba9315109cb6f6e6d03b9ce9525', 'STUDENT', 'Alex', 'Smith', true)
ON CONFLICT (id) DO NOTHING;
