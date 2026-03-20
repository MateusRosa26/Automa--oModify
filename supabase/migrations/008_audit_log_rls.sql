-- 008_audit_log_rls.sql
-- Allow all authenticated users to read audit_log (previously admin-only)
-- Required for Overview page activity feed

DROP POLICY IF EXISTS "audit_log: admin read" ON public.audit_log;
CREATE POLICY "audit_log: authenticated read" ON public.audit_log
  FOR SELECT TO authenticated USING (true);
