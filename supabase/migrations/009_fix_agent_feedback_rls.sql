-- 009_fix_agent_feedback_rls.sql
-- Fix: agent_feedback INSERT blocked by RLS even for admin/operator users
-- The FOR ALL USING policy wasn't properly allowing INSERT operations

-- Drop the broken policy
DROP POLICY IF EXISTS "agent_feedback: admin/operator full access" ON public.agent_feedback;

-- Recreate with explicit INSERT permission using WITH CHECK
CREATE POLICY "agent_feedback: admin/operator select" ON public.agent_feedback
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "agent_feedback: admin/operator insert" ON public.agent_feedback
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "agent_feedback: admin/operator update" ON public.agent_feedback
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "agent_feedback: admin/operator delete" ON public.agent_feedback
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );
