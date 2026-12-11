-- ==============================================================================
-- LIVE EXAM INVIGILATION & PROCTOR COMMAND CENTER MIGRATION
-- ==============================================================================
-- 100% IDEMPOTENT & SAFE TO RUN MULTIPLE TIMES
-- Preserves all existing tables and rows with zero data loss.
-- ==============================================================================

-- 1. ADD LIVE INVIGILATION TELEMETRY & PROCTOR CONTROL COLUMNS TO cbt_results
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS last_heartbeat_at TIMESTAMPTZ;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS extra_time_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS is_paused BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS pause_reason TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS proctor_message TEXT;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS proctor_message_at TIMESTAMPTZ;
ALTER TABLE public.cbt_results ADD COLUMN IF NOT EXISTS answered_count INTEGER NOT NULL DEFAULT 0;

-- 2. HIGH-PERFORMANCE INDEXES FOR LIVE INVIGILATION QUERIES
CREATE INDEX IF NOT EXISTS idx_cbt_results_exam_status
  ON public.cbt_results (exam_id, status);

CREATE INDEX IF NOT EXISTS idx_cbt_results_heartbeat
  ON public.cbt_results (exam_id, last_heartbeat_at DESC);

-- 3. ENSURE SERVICE-LEVEL ACCESS REMAINS UNRESTRICTED ON cbt_results
ALTER TABLE public.cbt_results DISABLE ROW LEVEL SECURITY;
