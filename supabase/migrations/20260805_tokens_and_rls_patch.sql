-- Supabase Patch for Existing Installations
-- Run this in your Supabase SQL Editor if you already ran the previous schema

-- 1. Create Dedicated CBT Tokens Table
CREATE TABLE IF NOT EXISTS cbt_tokens (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES cbt_exams(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  status TEXT DEFAULT 'unused',
  used_by TEXT,
  used_at TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cbt_tokens_exam_id ON cbt_tokens (exam_id);
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_token ON cbt_tokens (token);
CREATE INDEX IF NOT EXISTS idx_cbt_tokens_status ON cbt_tokens (status);

-- 2. Ensure cbt_exams has all required columns
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS tokens JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS session TEXT;
ALTER TABLE cbt_exams ADD COLUMN IF NOT EXISTS term TEXT;

-- 3. Disable Row Level Security (RLS) so Supabase does not silently reject queries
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
