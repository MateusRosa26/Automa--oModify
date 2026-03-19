-- 006_post_performance.sql
-- Per-post performance metrics for self-learning feedback loop

CREATE TABLE IF NOT EXISTS public.post_performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.posts(id),
  idea_id uuid REFERENCES public.generated_ideas(id),
  published_at timestamptz,
  likes integer DEFAULT 0,
  comments integer DEFAULT 0,
  saves integer DEFAULT 0,
  shares integer DEFAULT 0,
  reach integer DEFAULT 0,
  impressions integer DEFAULT 0,
  engagement_rate numeric(5,2) DEFAULT 0,
  link_clicks integer DEFAULT 0,
  profile_visits integer DEFAULT 0,
  follows_from_post integer DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER post_performance_updated_at
  BEFORE UPDATE ON public.post_performance
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.post_performance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated read" ON public.post_performance
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write" ON public.post_performance
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
