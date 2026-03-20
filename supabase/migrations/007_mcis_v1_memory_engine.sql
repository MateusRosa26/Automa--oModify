-- 007_mcis_v1_memory_engine.sql
-- MCIS v1 Memory Engine: edit_diffs, inspiration_references, channel, snapshot

-- 1. Posts: Instagram ID for metric fetching
ALTER TABLE public.posts ADD COLUMN instagram_post_id text;
CREATE INDEX idx_posts_instagram_post_id ON public.posts (instagram_post_id) WHERE instagram_post_id IS NOT NULL;

-- 2. Generated Ideas: snapshot for edit tracking + channel
ALTER TABLE public.generated_ideas ADD COLUMN original_snapshot jsonb;
ALTER TABLE public.generated_ideas ADD COLUMN channel text NOT NULL DEFAULT 'instagram';

-- 3. Edit Diffs: classified operator edits
CREATE TABLE public.edit_diffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES public.generated_ideas(id) ON DELETE CASCADE,
  cycle_id uuid REFERENCES public.content_cycles(id),
  field text NOT NULL,
  original_value text,
  edited_value text,
  diff_category text NOT NULL,
  diff_detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_edit_diffs_idea_id ON public.edit_diffs (idea_id);
CREATE INDEX idx_edit_diffs_cycle_id ON public.edit_diffs (cycle_id);
ALTER TABLE public.edit_diffs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read" ON public.edit_diffs FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write" ON public.edit_diffs FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 4. Post Performance: add finalization flag
ALTER TABLE public.post_performance ADD COLUMN metrics_finalized boolean DEFAULT false;

-- 5. Inspiration References
CREATE TABLE public.inspiration_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  url text,
  description text NOT NULL,
  tags text[] DEFAULT '{}',
  pillar text,
  active boolean DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_inspiration_refs_type_active ON public.inspiration_references (type, active);
ALTER TABLE public.inspiration_references ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read" ON public.inspiration_references FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write" ON public.inspiration_references FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 6. System Credentials (tokens, API keys — service_role only)
CREATE TABLE public.system_credentials (
  id text PRIMARY KEY,
  value text NOT NULL,
  metadata jsonb DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.system_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_role only" ON public.system_credentials FOR ALL TO service_role USING (true) WITH CHECK (true);
