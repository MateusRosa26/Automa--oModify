-- 003_mcis_pipeline_additions.sql

-- 1. Adicionar updated_at + trigger em content_cycles
ALTER TABLE public.content_cycles ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
CREATE TRIGGER content_cycles_updated_at
  BEFORE UPDATE ON public.content_cycles
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- 2. Check constraint para max 3 iterações
ALTER TABLE public.generated_ideas ADD CONSTRAINT generated_ideas_max_iterations CHECK (iteration_count <= 3);
ALTER TABLE public.image_variations ADD CONSTRAINT image_variations_max_iterations CHECK (iteration_count <= 3);

-- 3. Criar bucket de storage para imagens geradas
INSERT INTO storage.buckets (id, name, public) VALUES ('content-images', 'content-images', true);

-- 4. Policy para acesso público de leitura nas imagens
CREATE POLICY "content-images: public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'content-images');

-- 5. Policy para service role escrever imagens
CREATE POLICY "content-images: service write" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'content-images');

-- 6. Policy para service role deletar imagens (regeneração)
CREATE POLICY "content-images: service delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'content-images');
