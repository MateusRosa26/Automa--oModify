-- ─── MCIS ENUMS ─────────────────────────────────────────────────────────────

CREATE TYPE cycle_status AS ENUM ('running', 'awaiting_approval', 'approved', 'completed', 'failed');
CREATE TYPE content_approval_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE content_format AS ENUM ('carousel', 'collage', 'single_image');

-- ─── MONTHLY GOALS ──────────────────────────────────────────────────────────

CREATE TABLE public.monthly_goals (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month                   date NOT NULL,
  followers_target        integer,
  reach_target            integer,
  engagement_rate_target  decimal(5,2),
  post_frequency          integer,
  strategic_context       text,
  content_priorities      text[] DEFAULT '{}',
  created_by              uuid REFERENCES public.users(id),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT monthly_goals_month_unique UNIQUE (month)
);

ALTER TABLE public.monthly_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "monthly_goals: admin/operator full access" ON public.monthly_goals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "monthly_goals: supervisor read" ON public.monthly_goals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

CREATE TRIGGER monthly_goals_updated_at
  BEFORE UPDATE ON public.monthly_goals
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- ─── CONTENT CYCLES ─────────────────────────────────────────────────────────

CREATE TABLE public.content_cycles (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_start    date NOT NULL,
  cycle_end      date NOT NULL,
  goal_id        uuid REFERENCES public.monthly_goals(id),
  status         cycle_status NOT NULL DEFAULT 'running',
  agent_outputs  jsonb DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.content_cycles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "content_cycles: admin/operator full access" ON public.content_cycles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "content_cycles: supervisor read" ON public.content_cycles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

-- ─── GENERATED IDEAS ────────────────────────────────────────────────────────

CREATE TABLE public.generated_ideas (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id             uuid NOT NULL REFERENCES public.content_cycles(id) ON DELETE CASCADE,
  scheduled_date       date NOT NULL,
  recommendation_rank  integer NOT NULL,
  title                text NOT NULL,
  copy                 text NOT NULL,
  hashtags             text[] DEFAULT '{}',
  cta                  text,
  format               content_format,
  slide_structure      jsonb,
  target_persona       text,
  content_pillar       text,
  quality_review       jsonb,
  approval_status      content_approval_status NOT NULL DEFAULT 'pending',
  rejection_reasons    text[] DEFAULT '{}',
  rejection_notes      text,
  iteration_count      integer NOT NULL DEFAULT 0,
  promoted_post_id     uuid REFERENCES public.posts(id),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER generated_ideas_updated_at
  BEFORE UPDATE ON public.generated_ideas
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.generated_ideas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "generated_ideas: admin/operator full access" ON public.generated_ideas
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "generated_ideas: supervisor read" ON public.generated_ideas
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

-- ─── IMAGE VARIATIONS ───────────────────────────────────────────────────────

CREATE TABLE public.image_variations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id           uuid NOT NULL REFERENCES public.generated_ideas(id) ON DELETE CASCADE,
  variation_number  integer NOT NULL,
  image_url         text NOT NULL,
  prompt_used       text,
  format            content_format,
  approval_status   content_approval_status NOT NULL DEFAULT 'pending',
  rejection_reasons text[] DEFAULT '{}',
  rejection_notes   text,
  iteration_count   integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER image_variations_updated_at
  BEFORE UPDATE ON public.image_variations
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.image_variations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "image_variations: admin/operator full access" ON public.image_variations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "image_variations: supervisor read" ON public.image_variations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

-- ─── AGENT FEEDBACK ─────────────────────────────────────────────────────────

CREATE TABLE public.agent_feedback (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type    text NOT NULL CHECK (entity_type IN ('idea', 'image')),
  entity_id      uuid NOT NULL,
  feedback_type  text[] DEFAULT '{}',
  feedback_notes text,
  reviewed_by    uuid REFERENCES public.users(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_agent_feedback_entity ON public.agent_feedback (entity_type, entity_id);

ALTER TABLE public.agent_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agent_feedback: admin/operator full access" ON public.agent_feedback
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "agent_feedback: supervisor read" ON public.agent_feedback
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );
