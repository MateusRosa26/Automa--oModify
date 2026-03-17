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
| Geração de carrosséis | Puppeteer (Railway) ou htmlcsstoimage.com |
| Banco de dados | Supabase (schema `modify_automation`) |
| Interface | Dashboard Next.js já existente + novas páginas |
| Notificação | Resend (email) |

---

## 3. Ciclos de Execução

### Ciclo Mensal — Agente de Metas
- **Quando:** Primeiro dia útil de cada mês às 7h (America/Sao_Paulo)
- **Também:** Reativável manualmente a qualquer momento via dashboard
- **Input:** Métricas do mês anterior (Supabase) + inputs manuais da equipe
- **Output:** OKRs do mês salvos em `monthly_goals`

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

**Ativação manual:** Via página de Metas no dashboard — equipe edita OKRs e adiciona contexto → botão "Reprocessar" → n8n reativa o agente e redistribui para o ciclo quinzenal ativo.

---

### Fase 1 — Pesquisa Paralela (3 agentes simultâneos)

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

#### Agente 1C — Calendário Editorial

**Responsabilidade:** Definir os melhores dias e horários para postar nas próximas 2 semanas.

**Input:** Outputs dos Agentes 1A e 1B + metas do mês + dados históricos de engajamento por dia/hora

**Output:** Calendário com dias recomendados, horários ideais por plataforma (Instagram vs TikTok) e tipo de conteúdo sugerido por dia.

---

### Fase 2 — Estratégia Sequencial

#### Agente 2 — Estrategista

**Responsabilidade:** Consolidar a pesquisa em um plano editorial coerente.

**Input:** Outputs completos dos 3 agentes da Fase 1 + metas do mês + brand context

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

### Fase 3 — Copy Paralelo (1 agente por dia)

#### Agente 3 — Copy por Dia

**Responsabilidade:** Gerar ideias de conteúdo com copy completo para cada dia.

**Input:** Estratégia do dia + brand context + histórico de copies aprovados

**Output por dia:**
```json
{
  "recommended_idea": {
    "title": "5 marcas brasileiras de moda praia que você precisa conhecer",
    "copy": "...",
    "hashtags": ["#modabrasileira", "#beachwear", ...],
    "cta": "Clica no link da bio e descubra",
    "slide_structure": ["Slide 1: gancho", "Slide 2-5: marcas", "Slide 6: CTA"]
  },
  "fallback_1": { ... },
  "fallback_2": { ... }
}
```

**Tom obrigatório:** Sempre alinhado com brand context — amigável, sem jargões, storytelling humano, nunca fast fashion.

---

### Fase 4 — Imagens + Revisão de Qualidade (paralelo)

#### Agente 4A — Gerador de Imagem

**Responsabilidade:** Gerar 3 variações visuais para a ideia recomendada de cada dia.

**Input:** Copy + tema + formato + paleta Modify + estilo editorial

**Para colagens:** Prompt estruturado → Flux.1 Pro via fal.ai → 3 variações

**Para carrosséis:** HTML template com identidade Modify → Puppeteer/htmlcsstoimage → slides PNG

**Output:** 3 URLs de imagem salvas em `image_variations`

#### Agente 4B — Revisor de Qualidade

**Responsabilidade:** Validar todo o conteúdo gerado antes de chegar ao humano.

**Input:** Copy + imagens geradas + brand context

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

**4.** Máximo de 3 iterações automáticas por item. Na 4ª reprovação, sistema sinaliza necessidade de intervenção humana mais profunda (reunião de alinhamento criativo).

---

## 5. Banco de Dados — Novas Tabelas

### `monthly_goals`
```sql
id uuid PRIMARY KEY
month date NOT NULL -- primeiro dia do mês
followers_target integer
reach_target integer
engagement_rate_target decimal
post_frequency integer
strategic_context text -- input livre da equipe
content_priorities text[] -- pilares priorizados
created_by uuid REFERENCES users(id)
created_at timestamptz DEFAULT now()
updated_at timestamptz DEFAULT now()
```

### `content_cycles`
```sql
id uuid PRIMARY KEY
cycle_start date NOT NULL -- início da quinzena
cycle_end date NOT NULL
goal_id uuid REFERENCES monthly_goals(id)
status text -- 'running' | 'awaiting_approval' | 'approved' | 'completed'
agent_outputs jsonb -- outputs brutos dos agentes de pesquisa
created_at timestamptz DEFAULT now()
```

### `generated_ideas`
```sql
id uuid PRIMARY KEY
cycle_id uuid REFERENCES content_cycles(id)
scheduled_date date NOT NULL
is_recommended boolean DEFAULT false -- true = ideia principal, false = fallback
title text NOT NULL
copy text NOT NULL
hashtags text[]
cta text
format text -- 'carousel' | 'collage' | 'single_image'
slide_structure jsonb -- para carrosséis
target_persona text
content_pillar text
approval_status text -- 'pending' | 'approved' | 'rejected'
rejection_reasons text[] -- opções pré-definidas
rejection_notes text -- texto livre
iteration_count integer DEFAULT 0
created_at timestamptz DEFAULT now()
```

### `image_variations`
```sql
id uuid PRIMARY KEY
idea_id uuid REFERENCES generated_ideas(id)
variation_number integer -- 1, 2 ou 3
image_url text NOT NULL
prompt_used text
format text -- 'carousel' | 'collage' | 'single_image'
approval_status text -- 'pending' | 'approved' | 'rejected'
rejection_reasons text[]
rejection_notes text
iteration_count integer DEFAULT 0
created_at timestamptz DEFAULT now()
```

### `agent_feedback`
```sql
id uuid PRIMARY KEY
entity_type text -- 'idea' | 'image'
entity_id uuid
feedback_type text[] -- opções pré-definidas selecionadas
feedback_notes text -- texto livre
reviewed_by uuid REFERENCES users(id)
created_at timestamptz DEFAULT now()
```

---

## 6. Interface — Novas Páginas no Dashboard

### Página: `/dashboard/goals` — Metas Mensais
- Visualizar OKRs do mês ativo
- Editar metas (followers, reach, engagement, frequência)
- Campo de contexto livre ("lançamento de coleção verão semana que vem")
- Botão "Reprocessar" → aciona Agente de Metas + redistribui para ciclo quinzenal ativo
- Histórico de metas dos meses anteriores vs realizado

### Página: `/dashboard/ideas` (já existe — expandir)
- Exibir ideias geradas por ciclo (agrupadas por data)
- Para cada dia: ideia recomendada em destaque + 2 fallbacks colapsados
- Para cada ideia: 3 variações de imagem lado a lado
- Botões: Aprovar / Reprovar (abre formulário de feedback)
- Badge do Revisor de Qualidade — alertas sinalizados antes da aprovação
- Status do ciclo atual (em andamento / aguardando aprovação / concluído)

---

## 7. Notificações

**Ao concluir um ciclo quinzenal:**
Email via Resend para toda a equipe:
- Resumo: X ideias geradas para Y dias de postagem
- Link direto para `/dashboard/ideas` para revisar
- Prazo sugerido para aprovação (48h antes do primeiro post)

**Ao concluir reprovação + regeneração:**
Email para o operador que reprovou:
- "Nova versão gerada para [título da ideia]"
- Link direto para o item no dashboard

---

## 8. Critérios de Sucesso

| Critério | Métrica |
|---|---|
| Ciclo quinzenal completo sem erro | < 30 min do trigger ao email de notificação |
| Qualidade do conteúdo | Revisor de Qualidade aprova > 80% sem sinalizar problemas |
| Taxa de aprovação humana | > 60% das ideias aprovadas na primeira iteração |
| Redução de interação humana | Meta: < 15 min de revisão por ciclo quinzenal em 3 meses |
| Cobertura do calendário | 100% dos dias de postagem cobertos por ciclo |
