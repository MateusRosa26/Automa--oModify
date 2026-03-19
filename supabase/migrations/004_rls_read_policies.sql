-- 004_rls_read_policies.sql
-- Add read policies for authenticated users on MCIS tables

CREATE POLICY "authenticated read" ON public.content_cycles FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated read" ON public.generated_ideas FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated read" ON public.image_variations FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated read" ON public.monthly_goals FOR SELECT TO authenticated USING (true);

CREATE POLICY "authenticated update" ON public.generated_ideas FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated update" ON public.image_variations FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated update" ON public.content_cycles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "authenticated write" ON public.monthly_goals FOR ALL TO authenticated USING (true) WITH CHECK (true);
