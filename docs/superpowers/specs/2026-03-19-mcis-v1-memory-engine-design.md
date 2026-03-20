# MCIS v1 — Memory Engine Design Spec

> Sistema de memória estruturada para aprendizado contínuo dos agentes de IA de marketing.
> Evolução do MVP para um sistema que aprende com performance real, edições do operador e referências visuais.
> Versão 1.0 | Março 2026

---

## 1. Visão Geral

### Problema

O MVP gera conteúdo de qualidade razoável mas não evolui. Os agents recebem feedback desestruturado (lista de rejeições recentes) e não têm exemplos concretos do que o operador considera bom. As imagens são desconectadas do conceito do post e seguem a paleta de cores literalmente demais.

### Solução

Introduzir uma camada de memória estruturada entre o pipeline e os agents, composta de 3 trackers que alimentam um Style Profile recalculado a cada ciclo. Expandir para multi-canal (Instagram + TikTok) reutilizando a mesma estratégia.

### Princípios

- **Aprendizado passivo** — o sistema aprende sem exigir ação extra do operador
- **Contexto estruturado** — agents recebem JSON com padrões, não texto livre
- **Custo marginal** — +$0.35/ciclo para ter TikTok + aprendizado
- **Retrocompatível** — tudo que existe continua funcionando

---

## 2. Arquitetura

### Camadas de contexto

```
ESTÁTICO (dashboard /brand)         DINÂMICO (memory engine)
┌─────────────────────┐            ┌──────────────────────┐
│ Brand Context        │            │ Style Profile         │
│ • Missão, tom, paleta│            │ • Performance data    │
│ • Personas, pilares  │            │ • Edit diffs          │
│ (editado manualmente)│            │ • Referências         │
└──────────┬──────────┘            └──────────┬───────────┘
           └────────────┬─────────────────────┘
                        ▼
               Agent Context Builder
                        │
                        ▼
               Contexto unificado → todos os agents
```

### Memory Engine — 3 inputs

```
Performance Tracker ──┐
Edit Diffs Tracker  ──┼──→ Style Profile Generator ──→ Agent Context Builder
References Bank     ──┘
```

---

## 3. Performance Tracker

### Objetivo

Capturar métricas reais de cada post publicado no Instagram e identificar padrões de performance por pilar, formato, persona e estilo de hook.

### Fluxo

1. Operador aprova idea → publica no Instagram → cola link do post no dashboard
2. Sistema extrai `instagram_post_id` do link
3. Workflow 8 (daily, 10h) busca métricas via Instagram Graph API para posts com 48h+
4. Salva em `post_performance`
5. Style Profile recalcula padrões

### Alterações no banco

```sql
-- Novo campo em posts
ALTER TABLE public.posts ADD COLUMN instagram_post_id text;

-- post_performance já existe (migration 006)
```

### Workflow 8 — Performance Collector

```
[Schedule Daily 10h] → [Config] → [Fetch posts with instagram_post_id and no recent metrics]
  → [Instagram Graph API: GET /{post_id}/insights]
  → [Save to post_performance]
  → [Recalculate Style Profile patterns]
```

**Métricas coletadas:** impressions, reach, likes, comments, saves, shares, engagement_rate

**Fallback:** PostPerformanceForm manual continua disponível no dashboard.

### Instagram Graph API

- Endpoint: `GET /{ig-media-id}/insights`
- Metrics: `impressions,reach,saved,likes,comments,shares`
- Auth: Facebook Graph API token com `instagram_basic` + `instagram_manage_insights`
- Rate limit: 200 calls/hour (suficiente para nosso volume)

### Style Profile — output do Performance Tracker

```json
{
  "performance": {
    "top_posts": [
      { "title": "...", "pillar": "Descoberta", "format": "carousel",
        "engagement": 5.2, "hook_type": "pergunta", "saves_ratio": 0.12 }
    ],
    "worst_posts": [...],
    "patterns": {
      "best_pillar": "Descoberta (avg 4.1%)",
      "best_format": "carousel (avg 3.8% vs collage 2.1%)",
      "best_day": "quinta (avg 3.5%)",
      "best_hook": "pergunta provocativa (avg 4.2%)",
      "saves_insight": "posts com CTA 'salve' têm 2x mais saves"
    }
  }
}
```

---

## 4. Edit Diffs Tracker

### Objetivo

Capturar o delta entre o que o agent gerou e o que o operador publicou. Classificar os tipos de edição para que os agents aprendam as preferências do operador sem instrução explícita.

### Fluxo

1. Agent 3 gera idea → salva estado original em `original_snapshot`
2. Operador edita (título, copy, hashtags, CTA) no dashboard
3. Ao clicar "Aprovar e promover", sistema calcula diff
4. Diff enviado ao Haiku para classificação
5. Classificação salva em `edit_diffs`
6. Style Profile acumula padrões

### Alterações no banco

```sql
-- Snapshot do estado original gerado pelo agent
ALTER TABLE public.generated_ideas ADD COLUMN original_snapshot jsonb;

-- Tabela de diffs classificados
CREATE TABLE public.edit_diffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id uuid REFERENCES public.generated_ideas(id),
  field text NOT NULL, -- title, copy, hashtags, cta
  original_value text,
  edited_value text,
  diff_category text, -- tone_shift, length_change, hook_change, cta_change, hashtag_change, structure_change
  diff_detail text, -- "descritivo → provocativo", "encurtou 40%"
  created_at timestamptz NOT NULL DEFAULT now()
);
```

### Classificação via Haiku

Uma chamada ao `claude-haiku-4-5-20251001` por edição:

```
System: "Classifique esta edição de conteúdo de marketing. Retorne JSON:
  { field, diff_category, diff_detail }"

User: "Original: {title_original}
Editado: {title_edited}"

→ { "field": "title", "diff_category": "hook_change", "diff_detail": "descritivo para provocativo" }
```

**Custo:** ~$0.005 por classificação × ~5 edições/ciclo = ~$0.025/ciclo

### Style Profile — output do Edit Diffs Tracker

```json
{
  "operator_preferences": {
    "title_pattern": "72% das edições trocam descritivo por provocativo",
    "copy_length": "operador encurta copy em média 30%",
    "hashtag_pattern": "remove genéricas, mantém branded + nicho",
    "cta_pattern": "prefere 'salve' sobre 'siga' (60% dos casos)",
    "total_edits": 15,
    "edit_rate": "38% dos posts são editados antes de publicar"
  }
}
```

---

## 5. References Bank

### Objetivo

Permitir que o operador salve inspirações visuais, de copy e conceituais que os agents usam como exemplos concretos ao gerar conteúdo.

### Tabela

```sql
CREATE TABLE public.references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL, -- visual, copy, concept
  url text, -- link externo (opcional)
  description text NOT NULL, -- o que o operador gostou
  tags text[] DEFAULT '{}', -- visual, editorial, collage, hook, carousel, organic, etc.
  pillar text, -- pilar relacionado (opcional)
  active boolean DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
```

### Dashboard `/references`

Página com:
- Botão "+ Adicionar referência"
- Cards com thumbnail (se URL de imagem), descrição, tags
- Filtro por tipo (visual / copy / concept) e tags
- Toggle ativo/inativo por referência

### Integração com agents

O Agent Context Builder filtra referências por tipo e injeta no contexto:
- Agent 4A recebe referências `type: visual` (máx 5 mais recentes)
- Agent 3 recebe referências `type: copy` (máx 5)
- Agent 2 recebe referências `type: concept` (máx 3)

### Style Profile — output do References Bank

```json
{
  "references": {
    "visual": [
      { "description": "Luz dourada em varanda, cerâmica artesanal, paleta quente com verdes naturais", "tags": ["editorial", "outdoor"] }
    ],
    "copy": [
      { "description": "Hook com pergunta retórica + dado surpreendente", "tags": ["hook", "carousel"] }
    ],
    "concept": [
      { "description": "Bastidores de produção artesanal — mostrar processo", "tags": ["transparencia"] }
    ]
  }
}
```

---

## 6. Style Profile Generator

### Objetivo

Consolidar os outputs dos 3 trackers em um único JSON estruturado que todos os agents recebem.

### Quando recalcula

A cada execução do Workflow 6 (biweekly) e do Workflow 8 (daily). O profile é calculado no nó Load Feedback (renomeado para Agent Context Builder).

### Schema completo

```json
{
  "performance": {
    "top_posts": [...],
    "worst_posts": [...],
    "patterns": { "best_pillar": "...", "best_format": "...", "best_hook": "..." }
  },
  "operator_preferences": {
    "title_pattern": "...",
    "copy_length": "...",
    "cta_pattern": "...",
    "edit_rate": "..."
  },
  "references": {
    "visual": [...],
    "copy": [...],
    "concept": [...]
  },
  "feedback": {
    "recent_rejections": [...],
    "approval_rate": "...",
    "common_rejection_reasons": [...]
  }
}
```

### Injeção nos agents

O Agent Context Builder monta o contexto final:

```
<brand_context>
  {Brand Context do dashboard /brand — estático}
</brand_context>

<style_profile>
  {Style Profile — dinâmico, recalculado}
</style_profile>

<visual_references>
  {Referências visuais filtradas — para Agent 4A}
</visual_references>
```

---

## 7. Multi-canal (Instagram + TikTok)

### Objetivo

Gerar conteúdo adaptado para TikTok a partir da mesma estratégia editorial, em 1 call consolidada por dia.

### Alterações

```sql
ALTER TABLE public.generated_ideas ADD COLUMN channel text NOT NULL DEFAULT 'instagram';
-- Valores: instagram, tiktok
```

### Agent 3 adaptado

Uma chamada por dia gera 3 ranks × 2 canais = 6 ideas:

```json
{
  "system": "Crie conteúdo para Instagram E TikTok baseado na mesma estratégia...",
  "messages": [{
    "content": "Estratégia do dia: ...\n\nGere 3 ranks para Instagram (carousel/collage, caption) + 3 ranks para TikTok (script 15-60s, hook forte 3s, trending format)"
  }]
}
```

### Output TikTok

```json
{
  "channel": "tiktok",
  "recommendation_rank": 1,
  "title": "Hook dos primeiros 3 segundos",
  "copy": "Script do vídeo com timestamps",
  "hashtags": ["#modifybr", "#modaautoral", "#fashiontok"],
  "cta": "Segue pra não perder",
  "format": "reel",
  "slide_structure": [
    { "timestamp": "0-3s", "type": "hook", "text": "Você sabia que..." },
    { "timestamp": "3-15s", "type": "content", "text": "..." },
    { "timestamp": "15-20s", "type": "cta", "text": "..." }
  ]
}
```

### Dashboard

Tab selector no `/dashboard/content`:
```
[Instagram] [TikTok] [Todos]
```

Imagens são geradas apenas para Instagram. TikTok não precisa de imagens geradas (é vídeo — o operador grava baseado no script).

### Custo

+1 call consolidada por dia × 8 dias = +8 calls, mas consolidadas em 1 por dia = +$0.30/ciclo.

---

## 8. Alterações no Agent 4A (Image Prompts)

### Problema atual

- Recebe só título + 200 chars do copy → imagens desconectadas do conceito
- Paleta como regra rígida → tudo monocromático terracota

### Mudanças

1. **Contexto completo:** Recebe copy inteiro + slide_structure + estratégia visual do Agent 2
2. **Referências visuais:** Recebe até 5 referências do References Bank
3. **Paleta como guia:** Instrução muda de "include hex #C97B4B" para "use a paleta da marca como base, mas priorize que a imagem conte a história do post. Variações naturais de cor são bem-vindas."

### Prompt atualizado (trecho)

```
<visual_references>
{referências do operador}
</visual_references>

<palette_guidance>
A paleta da marca (terracota, off-white, marrom, rosa) é uma REFERÊNCIA, não uma regra.
Priorize: a imagem conta a mesma história que o copy.
Permita: verdes naturais, azuis de céu, cores de cenário.
Mantenha: tom quente e orgânico geral.
</palette_guidance>

<content_context>
Copy completo: {copy}
Slides: {slide_structure}
Estratégia visual: {visual_direction do Agent 2}
</content_context>
```

---

## 9. Novas páginas do dashboard

### `/dashboard/references` — References Bank

- Grid de cards com referências
- Cada card: thumbnail (se imagem), descrição, tags, tipo, toggle ativo
- Modal de criação: tipo, URL (opcional), descrição, tags (multi-select)
- Filtros: tipo (visual/copy/concept), tags, pilar

### Alterações em `/dashboard/content`

- Tab selector por canal (Instagram / TikTok / Todos)
- Campo "Link do Instagram" após aprovação
- Métricas inline (já existe PostPerformanceForm)

---

## 10. Novos workflows n8n

### Workflow 8 — Performance Collector

```
[Schedule Daily 10h] → [Config] → [Fetch posts with instagram_post_id where last_fetch > 48h]
  → [Loop: Instagram Graph API per post]
  → [Save metrics to post_performance]
```

**Nodes:** 5 (trigger, config, fetch posts, API call, save)

### Alterações no Workflow 6 v3

- **Load Feedback** → renomear para **Agent Context Builder**, reescrever para:
  1. Buscar Brand Context
  2. Calcular Style Profile (performance + diffs + references)
  3. Buscar References filtradas
  4. Montar contexto unificado
- **Prepare Copy** → gerar Instagram + TikTok em 1 call
- **Parse Copy** → parsear 6 ideas (3 ranks × 2 canais)
- **Save Ideas** → incluir campo `channel`
- **Prepare Image Prompts** → incluir copy completo + referências visuais + paleta como guia

### Alterações no Workflow 5

- **Agent Context Builder** também alimenta o Agent 0 com performance patterns

---

## 11. Schema de migrações

```sql
-- 007_mcis_v1_memory_engine.sql

-- Posts: Instagram ID for metric fetching
ALTER TABLE public.posts ADD COLUMN instagram_post_id text;
CREATE INDEX idx_posts_instagram_post_id ON public.posts (instagram_post_id) WHERE instagram_post_id IS NOT NULL;

-- Generated Ideas: snapshot for edit tracking + channel
ALTER TABLE public.generated_ideas ADD COLUMN original_snapshot jsonb;
ALTER TABLE public.generated_ideas ADD COLUMN channel text NOT NULL DEFAULT 'instagram';

-- Content format: add reel for TikTok
-- (format column is text, not enum — no migration needed, just allow 'reel' value)

-- Edit Diffs: classified operator edits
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

-- Inspiration References (avoiding reserved word "references")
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
```

### Correções da review

- **Tabela renomeada** de `references` para `inspiration_references` (evita palavra reservada do PostgreSQL)
- **ON DELETE CASCADE** em `edit_diffs.idea_id`
- **`cycle_id` denormalizado** em `edit_diffs` para facilitar agregações
- **Indexes** adicionados em `posts.instagram_post_id`, `edit_diffs.idea_id/cycle_id`, `inspiration_references.type+active`
- **RLS policies** explícitas para as duas novas tabelas (padrão `authenticated read/write`)

---

## 12. Estimativa de custo mensal (v1)

| Componente | Por ciclo | Por mês (2 ciclos) |
|-----------|----------|-------------------|
| Pipeline Instagram (blocos 1-6) | $2.25 | $4.50 |
| Pipeline TikTok (copy extra) | $0.30 | $0.60 |
| Edit Diffs (Haiku) | $0.025 | $0.05 |
| Monthly Goals (Workflow 5) | $0.10 | $0.10 |
| Performance Collector (Workflow 8) | $0.00 | $0.00 (API gratuita) |
| Regenerações (~3/ciclo) | $0.50 | $1.00 |
| **Total** | **~$3.18** | **~$6.25** |

---

## 13. Detalhes técnicos da review

### Instagram post ID: lookup do shortcode

A URL do Instagram (`instagram.com/p/ABC123/`) contém um **shortcode**, não o `ig_media_id` da Graph API. O Workflow 8 precisa fazer um lookup:

```
GET /{ig-user-id}/media?fields=id,shortcode,timestamp
→ Encontrar o post com shortcode matching → usar o `id` retornado
```

Alternativa: ao salvar o link, já resolver o shortcode para `ig_media_id` via API e salvar o ID real.

### Edit Diffs: mecanismo de trigger

1. **Quando salvar o snapshot:** No nó Parse Agent 3 do Workflow 6, ao salvar em `generated_ideas`, popular `original_snapshot` com `{title, copy, hashtags, cta, slide_structure}`
2. **Quando calcular o diff:** Na server action `promoteGeneratedIdeaToPost`, comparar estado atual vs `original_snapshot`
3. **Onde classificar:** Na mesma server action, chamada ao Haiku com structured output (tool_use com enum fixo de `diff_category`)
4. **Categorias fixas (enum):** `tone_shift`, `length_change`, `hook_change`, `cta_change`, `hashtag_change`, `structure_change`, `minor_edit`

### Instagram token refresh

- Token de longa duração (60 dias) armazenado nas credentials do n8n
- Workflow 8 verifica validade na primeira chamada — se 401, envia email de alerta ao admin
- Refresh manual: operador gera novo token no Facebook Developer Portal e atualiza no n8n
- Para v1.1: implementar refresh automático via `GET /oauth/access_token?grant_type=fb_exchange_token`

### Workflow 8: estratégia de fetch

- Posts publicados há 48h-7d: fetch diário (métricas ainda mudam)
- Posts publicados há 7d+: fetch final e marca como `metrics_finalized: true`
- Posts já finalizados: não busca mais

### Cold start (Style Profile vazio)

Quando não há dados suficientes:
- Performance: agents recebem `"performance": null` — usam apenas brand context
- Edit diffs: `"operator_preferences": null` — geram sem ajuste de estilo
- References: `"references": {"visual": [], "copy": [], "concept": []}` — sem exemplos concretos
- Comportamento idêntico ao MVP atual — fallback natural

### Style Profile: cálculo

O Style Profile é **calculado em código** (SQL + JavaScript no Agent Context Builder node):
- Agregações numéricas: SQL (avg engagement by pillar, count diffs by category)
- Resumos textuais: templates fixos em JS (`best_pillar: "${pillar} (avg ${avg}%)"`)
- Sem chamada LLM adicional — custo zero

### Server actions novas necessárias

```
src/app/actions/inspiration-references.ts
  - createReference(data)
  - updateReference(id, data)
  - toggleReference(id, active)
  - getReferences(filters?)

src/app/actions/generated-ideas.ts (alterações)
  - promoteGeneratedIdeaToPost → adicionar diff calculation + Haiku classification
```

---

## 14. O que NÃO entra (nunca ou futuro distante)

- **Auto-post via Instagram API** — risco de penalização/ban por automação. O operador publica manualmente e cola o link. Essa decisão é permanente até que o Meta mude as regras.
- LinkedIn (v1.1)
- TikTok metrics auto-fetch (v1.1 — foco primeiro em Instagram learning loop)
- Meta-agent que reescreve prompts automaticamente (v2)
- RAG com posts históricos em vector store (v2)
- Agent 4C visual reviewer com loop de auto-correção (v2)
- Reels/vídeo generation (v2)
