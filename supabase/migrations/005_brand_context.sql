-- 005_brand_context.sql
-- Editable brand context for AI agents

CREATE TABLE IF NOT EXISTS public.brand_context (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name text NOT NULL DEFAULT 'Modify',
  tagline text,
  mission text,
  tone_of_voice text,
  visual_identity text,
  target_personas text,
  content_pillars text,
  seasonality text,
  competitors text,
  glossary text,
  extra_notes text,
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER brand_context_updated_at
  BEFORE UPDATE ON public.brand_context
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.brand_context ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated read" ON public.brand_context
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "authenticated write" ON public.brand_context
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
