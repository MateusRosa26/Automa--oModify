# Modify Content Intelligence System (MCIS) — Design Spec

> **Status:** Aprovado pelo usuário — 17 Março 2026
> **Scope:** Sistema multi-agente de criação automática de conteúdo para Instagram e TikTok da Modify

---

## 1. Visão Geral

Sistema de agentes de IA que gera automaticamente o calendário editorial quinzenal da Modify — incluindo estratégia, copy e variações de imagem — com aprovação humana antes da publicação. O objetivo de longo prazo é reduzir progressivamente a interação humana até atingir criação de conteúdo 100% automatizada.

**Princípio central:** Os agentes não apenas criam conteúdo — eles criam conteúdo orientado a metas mensuráveis (seguidores, alcance, engajamento), com revisão estratégica antes de avançar para execução.

---

## 2. Stack Técnica

| Componente | Tecnologia |
|---|---|
| Orquestrador | n8n Cloud |
| Agentes de IA | Claude API (claude-sonnet-4-6) via HTTP Request |
| Pesquisa web | Perplexity API |
| Geração de imagem | Flux.1 Pro via fal.ai (~$0.05/imagem) |
| Geração de carrosséis | htmlcsstoimage.com ($9/mês — sem infra própria) |
| Banco de dados | Supabase (schema `modify_automation`) |
| Interface | Dashboard Next.js já existente + novas páginas |
| Notificação | Resend (email) |

> **Carrosséis — decisão definitiva:** htmlcsstoimage.com. Evita gerenciar infra de Puppeteer no Railway. API simples, compatível com n8n HTTP Request, templates HTML reutilizáveis.

---

## 3. Ciclos de Execução

### Ciclo Mensal — Agente de Metas
- **Quando:** Primeiro dia útil de cada mês às 7h (America/Sao_Paulo)
- **Também:** Reativável manualmente via dashboard a qualquer momento
- **Input:** Métricas do mês anterior (Supabase) + inputs manuais da equipe
- **Output:** OKRs do mês salvos via upsert em `monthly_goals`
- **Efeito de reativação manual:** As novas metas entram em vigor no **próximo ciclo quinzenal** — não reprocessa o ciclo em andamento para evitar conflitos com ideias já aprovadas

### Ciclo Quinzenal — Pipeline de Conteúdo
- **Quando:** Toda segunda-feira às 6h (semanas 1 e 3 do mês)
- **Também:** Reativável quando humano reprova conteúdo ou solicita nova rodada
- **Input:** Metas do mês ativo + dados históricos + referências da Modify
- **Output:** Ideias + variações de imagem prontas para aprovação no dashboard

---

## 4. Arquitetura de Agentes

### Agente 0 — Agente de Metas (mensal)

**Responsabilidade:** Definir e ajustar os OKRs do mês.

**Input:**
- Métricas reais do mês anterior (`meta_campaign_snapshots`, `posts`)
- Metas do mês anterior e % de atingimento
- Inputs manuais da equipe (texto livre via dashboard)
- Contexto de marca (`modify_brand_context.md`)

**Output:**
```json
{
  "month": "2026-04",
  "goals": {
    "followers_target": 15000,
    "reach_target": 80000,
    "engagement_rate_target": 4.5,
    "post_frequency": 20
  },
  "strategic_context": "Mês de lançamento coleção verão — priorizar beachwear e colagens editoriais",
  "content_priorities": ["Descoberta", "Brasilidade", "Lifestyle consciente"]
}
```

**Persistência:** upsert em `monthly_goals` com `ON CONFLICT (month) DO UPDATE` — garante uma única linha por mês.

---

### Fase 1A — Pesquisa Paralela (Agentes 1A e 1B simultâneos)

#### Agente 1A — Pesquisa Web

**Responsabilidade:** Mapear tendências externas relevantes para o período.

**Input:** Data atual + documento de referências da Modify + metas do mês

**Fontes priorizadas:**
- Perfis de referência (Jacquemus, Rhode, Loja Três, Mertra)
- Sites de tendência (WGSN, Vogue Brasil, Elle Brasil)
- Calendário de moda brasileiro (SPFW, datas comemorativas)
- Conteúdo viral no Instagram/TikTok do setor (via Perplexity API)
- O que o agente julgar relevante adicionalmente

**Output:** Relatório de tendências — temas em alta, formatos performando, datas relevantes nas próximas 2 semanas, referências visuais.

#### Agente 1B — Análise de Métricas

**Responsabilidade:** Entender o que já funcionou para a Modify especificamente.

**Input:** Posts dos últimos 60 dias (`posts` table) + snapshots Meta Ads

**Output:** Análise de performance — melhores formatos, pilares de conteúdo com maior engajamento, horários que funcionaram, temas que geraram mais alcance.

---

### Fase 1B — Calendário Sequencial (após 1A e 1B concluírem)

#### Agente 1C — Calendário Editorial

**Responsabilidade:** Definir os melhores dias e horários para postar nas próximas 2 semanas.

**Input:** Outputs dos Agentes 1A e 1B + metas do mês + dados históricos de engajamento por dia/hora

> **Nota de implementação:** Este agente roda após a conclusão de 1A e 1B — não em paralelo com eles. O n8n deve aguardar ambos antes de disparar o Agente 1C.

**Output:** Calendário com dias recomendados, horários ideais por plataforma (Instagram vs TikTok) e tipo de conteúdo sugerido por dia.

---

### Fase 2 — Estratégia Sequencial

#### Agente 2 — Estrategista

**Responsabilidade:** Consolidar a pesquisa em um plano editorial coerente.

**Input:** Outputs completos dos Agentes 1A, 1B e 1C + metas do mês + brand context

**Output por dia de postagem:**
```json
{
  "date": "2026-04-07",
  "theme": "Moda praia brasileira — verão sem desperdício",
  "content_pillar": "Brasilidade",
  "format": "carousel",
  "target_persona": "A Consciente Criativa",
  "strategic_rationale": "Alta busca por beachwear sustentável + lançamento de coleção praia da marca parceira X"
}
```

#### Agente 2R — Revisor Estratégico

**Responsabilidade:** Validar o plano do Estrategista antes de avançar para copy e imagens.

**Input:** Plano completo do Agente 2 + metas do mês

**Critérios de validação:**
- O plano serve às metas do mês?
- Há variedade suficiente de pilares de conteúdo?
- O mix de formatos (carrossel/colagem) está adequado?
- Algum dia está com tema muito similar ao anterior?

**Output:**
- `approved: true` → avança para Fase 3
- `approved: false` → devolve para Agente 2 com feedback específico (máximo 2 iterações)

---

### Fase 3 — Copy Paralelo (1 agente por dia, simultâneos)

#### Agente 3 — Copy por Dia

**Responsabilidade:** Gerar ideias de conteúdo com copy completo para cada dia.

**Input:** Estratégia do dia + brand context + histórico de copies aprovados

**Output por dia (3 ideias rankeadas):**
```json
{
  "ideas": [
    {
      "rank": 1,
      "title": "5 marcas brasileiras de moda praia que você precisa conhecer",
      "copy": "...",
      "hashtags": ["#modabrasileira", "#beachwear"],
      "cta": "Clica no link da bio e descubra",
      "slide_structure": ["Slide 1: gancho", "Slide 2-5: marcas", "Slide 6: CTA"]
    },
    { "rank": 2, ... },
    { "rank": 3, ... }
  ]
}
```

> `rank: 1` = ideia recomendada, `rank: 2` e `rank: 3` = fallbacks. Salvo em `generated_ideas.recommendation_rank`.

**Tom obrigatório:** Sempre alinhado com brand context — amigável, sem jargões, storytelling humano, nunca fast fashion.

---

### Fase 4 — Imagens por dia (paralelo entre dias)

#### Agente 4A — Gerador de Imagem (sequencial dentro de cada dia)

**Responsabilidade:** Gerar 3 variações visuais para a ideia `rank: 1` de cada dia.

**Input:** Copy + tema + formato + paleta Modify + estilo editorial

**Para colagens:** Prompt estruturado → Flux.1 Pro via fal.ai → 3 variações

**Para carrosséis:** HTML template com identidade Modify → htmlcsstoimage.com → slides PNG

**Output:** 3 URLs de imagem salvas em `image_variations`

#### Agente 4B — Revisor de Qualidade (sequencial, após 4A concluir para o dia)

**Responsabilidade:** Validar todo o conteúdo do dia antes de chegar ao humano.

**Input:** Copy + imagens geradas + brand context

> **Nota de implementação:** 4B roda após 4A para cada dia — não em paralelo com 4A. A paralelização é entre dias, não dentro do mesmo dia.

**Verifica:**
- Tom de voz alinhado com a Modify?
- Imagens dentro da paleta e estética definida?
- Copy sem erros, sem jargões proibidos, sem linguagem fast fashion?
- CTA presente e claro?

**Output:** `approved` ou lista de problemas detectados (não bloqueia — sinaliza para o humano junto com o conteúdo)

---

### Loop de Reprovação Humana

Quando o operador reprova uma ideia ou imagem no dashboard:

**1.** Formulário de feedback:
- Opções pré-definidas: `tom errado` / `imagem fora da paleta` / `tema não relevante` / `copy muito longo` / `ideia já usada` / `outro`
- Campo aberto: texto livre para detalhar

**2.** n8n reativa apenas o agente responsável:
- Reprovação de copy → reativa Agente 3 com feedback como contexto
- Reprovação de imagem → reativa Agente 4A com feedback como contexto

**3.** Agente gera novas variações → salva no Supabase → notifica equipe por email

**4.** Máximo de 3 iterações automáticas por item. Na 4ª reprovação, sistema envia email de alerta sinalizando necessidade de intervenção humana mais profunda.

---

### Tratamento de Erros

Qualquer fase que falhar (timeout, erro de API) deve:
1. Setar `content_cycles.status = 'failed'`
2. Salvar o erro em `content_cycles.agent_outputs` com fase e mensagem de erro
3. Enviar email via Resend para o admin com: fase que falhou, mensagem de erro, link para o ciclo no dashboard

**Tempo máximo estimado por ciclo:** ~45 minutos (inclui geração paralela de imagens Flux.1 Pro para 10 dias × 3 variações).

---

### Promoção de Ideia Aprovada para Post

Quando o operador aprova uma ideia no dashboard:
1. Server action cria um registro em `posts` com os dados da ideia aprovada
2. `generated_ideas.promoted_post_id` é atualizado com o UUID do post criado
3. O post entra no calendário e dispara o Workflow 2 (Dashboard → Google Calendar) via webhook existente

---

## 5. Banco de Dados — Novas Tabelas

### Enums adicionais
```sql
CREATE TYPE cycle_status AS ENUM ('running', 'awaiting_approval', 'approved', 'completed', 'failed');
CREATE TYPE content_approval_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE content_format AS ENUM ('carousel', 'collage', 'single_image');
```

### `monthly_goals`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid()
month date NOT NULL  -- sempre o primeiro dia do mês (ex: 2026-04-01). Normalizar antes de inserir.
UNIQUE (month)  -- uma linha por mês; upsert via ON CONFLICT (month) DO UPDATE
followers_target integer
reach_target integer
engagement_rate_target decimal
post_frequency integer
strategic_context text
content_priorities text[]
created_by uuid REFERENCES users(id)
created_at timestamptz DEFAULT now()
updated_at timestamptz DEFAULT now()
```

### `content_cycles`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid()
cycle_start date NOT NULL
cycle_end date NOT NULL
goal_id uuid REFERENCES monthly_goals(id)
status cycle_status DEFAULT 'running'
agent_outputs jsonb DEFAULT '{}'  -- outputs brutos + erros por fase
created_at timestamptz DEFAULT now()
```

### `generated_ideas`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid()
cycle_id uuid REFERENCES content_cycles(id)
scheduled_date date NOT NULL
recommendation_rank integer NOT NULL  -- 1 = recomendada, 2 e 3 = fallbacks
title text NOT NULL
copy text NOT NULL
hashtags text[]
cta text
format content_format
slide_structure jsonb
target_persona text
content_pillar text
approval_status content_approval_status DEFAULT 'pending'
rejection_reasons text[]
rejection_notes text
iteration_count integer DEFAULT 0
promoted_post_id uuid REFERENCES posts(id)  -- preenchido quando aprovada e promovida
created_at timestamptz DEFAULT now()
```

### `image_variations`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid()
idea_id uuid REFERENCES generated_ideas(id)
variation_number integer NOT NULL  -- 1, 2 ou 3
image_url text NOT NULL
prompt_used text
format content_format
approval_status content_approval_status DEFAULT 'pending'
rejection_reasons text[]
rejection_notes text
iteration_count integer DEFAULT 0
created_at timestamptz DEFAULT now()
```

### `agent_feedback`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid()
entity_type text NOT NULL CHECK (entity_type IN ('idea', 'image'))
entity_id uuid NOT NULL    -- polimórfico: sem FK; cascade tratado na camada de aplicação
feedback_type text[]
feedback_notes text
reviewed_by uuid REFERENCES users(id)
created_at timestamptz DEFAULT now()

-- índice para performance de queries
CREATE INDEX idx_agent_feedback_entity ON agent_feedback (entity_type, entity_id);
```

### RLS Policies (todas as novas tabelas)
```sql
-- Padrão: admin e operator têm acesso total; supervisor somente leitura
ALTER TABLE monthly_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE image_variations ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_feedback ENABLE ROW LEVEL SECURITY;

-- Exemplo de policy (replicar para cada tabela):
CREATE POLICY "admin_operator_full_access" ON monthly_goals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'operator'))
  );

CREATE POLICY "supervisor_read" ON monthly_goals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'supervisor')
  );
-- (repetir para content_cycles, generated_ideas, image_variations, agent_feedback)
```

---

## 6. Interface — Novas Páginas no Dashboard

### Página: `/dashboard/goals` — Metas Mensais
- Visualizar OKRs do mês ativo
- Editar metas (followers, reach, engagement, frequência)
- Campo de contexto livre
- Botão "Salvar" → upsert em `monthly_goals` (efeito no próximo ciclo quinzenal)
- Histórico de metas dos meses anteriores vs realizado

### Página: `/dashboard/ideas` (já existe — expandir)
- Exibir ideias geradas por ciclo (agrupadas por data)
- Para cada dia: ideia `rank 1` em destaque + fallbacks colapsados
- Para cada ideia: 3 variações de imagem lado a lado
- Botões: Aprovar (promove para `posts`) / Reprovar (abre formulário de feedback)
- Badge do Revisor de Qualidade — alertas sinalizados antes da aprovação
- Status do ciclo atual

---

## 7. Notificações

**Ao concluir ciclo quinzenal com sucesso:**
Email via Resend para toda a equipe:
- Resumo: X ideias geradas para Y dias de postagem
- Link para `/dashboard/ideas`
- Prazo sugerido para aprovação (48h antes do primeiro post)

**Ao concluir regeneração após reprovação:**
Email para o operador que reprovou com link direto para o item.

**Em caso de falha de ciclo:**
Email para admin com: fase que falhou, mensagem de erro, link para o ciclo.

---

## 8. Critérios de Sucesso

| Critério | Métrica |
|---|---|
| Ciclo quinzenal completo sem erro | < 45 min do trigger ao email de notificação |
| Qualidade do conteúdo | Revisor de Qualidade aprova > 80% sem sinalizar problemas |
| Taxa de aprovação humana | > 60% das ideias aprovadas na primeira iteração |
| Redução de interação humana | Meta: < 15 min de revisão por ciclo quinzenal em 3 meses |
| Cobertura do calendário | 100% dos dias de postagem cobertos por ciclo |
