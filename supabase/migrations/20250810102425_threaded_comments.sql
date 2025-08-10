-- ========================================
-- Migration: Add threaded comments support
-- ========================================

-- Extend startup_comments table with threading support
ALTER TABLE public.startup_comments 
ADD COLUMN IF NOT EXISTS parent_comment_id uuid REFERENCES public.startup_comments(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS score int NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Create comment_votes table
CREATE TABLE IF NOT EXISTS public.comment_votes (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  comment_id uuid NOT NULL REFERENCES public.startup_comments(id) ON DELETE CASCADE,
  value smallint NOT NULL CHECK (value IN (-1,1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, comment_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sc_startup ON public.startup_comments(startup_id);
CREATE INDEX IF NOT EXISTS idx_sc_parent ON public.startup_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_sc_score_created ON public.startup_comments(score DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sc_not_deleted ON public.startup_comments(is_deleted) WHERE is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_cv_comment ON public.comment_votes(comment_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS trg_sc_updated_at ON public.startup_comments;
CREATE TRIGGER trg_sc_updated_at
  BEFORE UPDATE ON public.startup_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Create score recalculation trigger function
CREATE OR REPLACE FUNCTION public.apply_comment_vote()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.startup_comments c
    SET score = COALESCE((
      SELECT SUM(value)::int FROM public.comment_votes v WHERE v.comment_id = c.id
    ), 0)
  WHERE c.id = COALESCE(NEW.comment_id, OLD.comment_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers for score updates
DROP TRIGGER IF EXISTS trg_cv_change_score_i ON public.comment_votes;
DROP TRIGGER IF EXISTS trg_cv_change_score_u ON public.comment_votes;
DROP TRIGGER IF EXISTS trg_cv_change_score_d ON public.comment_votes;

CREATE TRIGGER trg_cv_change_score_i 
  AFTER INSERT ON public.comment_votes
  FOR EACH ROW EXECUTE FUNCTION public.apply_comment_vote();

CREATE TRIGGER trg_cv_change_score_u 
  AFTER UPDATE ON public.comment_votes
  FOR EACH ROW EXECUTE FUNCTION public.apply_comment_vote();

CREATE TRIGGER trg_cv_change_score_d 
  AFTER DELETE ON public.comment_votes
  FOR EACH ROW EXECUTE FUNCTION public.apply_comment_vote();

-- Enable RLS on comment_votes table
ALTER TABLE public.comment_votes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for comment_votes
CREATE POLICY cv_select_all ON public.comment_votes 
  FOR SELECT USING (true);

CREATE POLICY cv_insert_self ON public.comment_votes 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY cv_update_self ON public.comment_votes 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY cv_delete_self ON public.comment_votes 
  FOR DELETE USING (auth.uid() = user_id);

-- Update existing startup_comments RLS policies to handle new columns
-- Drop old policies first
DROP POLICY IF EXISTS "delete_own_comment" ON public.startup_comments;
DROP POLICY IF EXISTS "insert_own_comment" ON public.startup_comments;
DROP POLICY IF EXISTS "select_public_comments" ON public.startup_comments;
DROP POLICY IF EXISTS "update_own_comment" ON public.startup_comments;

-- Ensure RLS is enabled for startup_comments
ALTER TABLE public.startup_comments ENABLE ROW LEVEL SECURITY;

-- Replace overly permissive read policy with visibility-aware policy
DROP POLICY IF EXISTS sc_select_all ON public.startup_comments;

-- Users can read comments iff they can read the startup:
--  - public startup, or
--  - startup owner, or
--  - explicitly granted in startup_access
CREATE POLICY sc_select_visible ON public.startup_comments
FOR SELECT USING (
  EXISTS (
    SELECT 1
    FROM public.startups s
    WHERE s.id = startup_comments.startup_id
      AND (
        s.visibility = 'public'
        OR s.user_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.startup_access a
          WHERE a.startup_id = s.id AND a.user_id = auth.uid()
        )
      )
  )
);

-- Keep self-insert/self-update as implemented (already present):
-- sc_insert_self (WITH CHECK auth.uid() = user_id)
-- sc_update_self (USING auth.uid() = user_id)
-- sc_delete_soft (USING auth.uid() = user_id)

-- Create new policies that handle the new columns
CREATE POLICY sc_insert_self ON public.startup_comments 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY sc_update_self ON public.startup_comments 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY sc_delete_soft ON public.startup_comments 
  FOR UPDATE USING (auth.uid() = user_id);

-- Add comment to document the migration
COMMENT ON TABLE public.startup_comments IS 'Startup comments with threading support, voting, and soft delete';
COMMENT ON TABLE public.comment_votes IS 'User votes on comments (-1 for downvote, 1 for upvote)';
COMMENT ON COLUMN public.startup_comments.parent_comment_id IS 'References parent comment for threading (NULL for top-level)';
COMMENT ON COLUMN public.startup_comments.score IS 'Aggregated score from votes';
COMMENT ON COLUMN public.startup_comments.is_deleted IS 'Soft delete flag - content is hidden but preserved';
COMMENT ON COLUMN public.startup_comments.updated_at IS 'Last modification timestamp';

-- Document the "no hard delete" intent with a no-op policy
-- This policy prevents any DELETE operations, enforcing soft-delete only
DROP POLICY IF EXISTS sc_delete_none ON public.startup_comments;
CREATE POLICY sc_delete_none ON public.startup_comments
  FOR DELETE TO authenticated USING (false);
