# MCIS Agent Pipeline — Design Spec

> Sistema de agentes de IA para geração automática de conteúdo de marketing para a Modify.
> Versão 1.0 | Março 2026

---

## 1. Visão Geral

Pipeline de 8 agentes de IA orquestrados via n8n Cloud, utilizando Claude Sonnet 4 (Anthropic API) para geração de texto e Flux.1 Pro (fal.ai) para geração de imagens. O sistema produz ~7-8 posts por ciclo quinzenal com copy completo, hashtags, CTA e 3 variações de imagem por ideia.

### Princípios

- **Autonomia progressiva** — começa com aprovação total, evolui para auto-aprovação
- **Feedback loop** — cada rejeição alimenta os próximos ciclos
- **Independência de workflows** — cada workflow lê/escreve no Supabase, sem chamadas diretas entre workflows
- **Execução isolada primeiro** — todos os workflows são testáveis manualmente antes de automatizar

### Tech Stack

| Componente | Serviço |
|---|---|
| Orquestração | n8n Cloud |
| Agentes de texto | Claude Sonnet 4 (Anthropic API) |
| Geração de imagem | Flux.1 Pro (fal.ai) |
| Banco de dados | Supabase (PostgreSQL + RLS) |
| Notificações | Resend (email) |
| Frontend | Next.js + Vercel (já implementado) |

---

## 2. Arquitetura de Workflows

### 2 Workflows

| Workflow | Trigger | Frequência | Agentes |
|---|---|---|---|
| **[5] Metas Mensais** | Manual → Schedule (1° dia útil, 7h) | Mensal | Agent 0 |
| **[6] Pipeline Quinzenal** | Manual → Schedule (seg semanas 1+3, 6h) | Quinzenal | Agents 1A, 1B, 1C, 2, 2R, 3, 4A, 4B |

### Fluxo de dados

```
Workflow 5 → monthly_goals
                ↓
Workflow 6 → content_cycles.agent_outputs → generated_ideas → image_variations
                                                                    ↓
                                                            Dashboard (/content)
                                                                    ↓
                                                            Aprovação humana
                                                                    ↓
                                                            Promover a post
                                                                    ↓
                                                            Sync Google Calendar (Workflow 2)
```

---

## 3. Workflow 5 — Agent 0 (Metas Mensais)

### Fluxo

```
[Trigger] → [Config] → [Fetch Dados Históricos] → [Claude: Propor Metas] → [Salvar em monthly_goals] → [Email: Notificar para aprovação]
```

### Contexto enviado ao Claude

- Métricas dos últimos 2 meses (meta_campaign_snapshots)
- Metas do mês anterior + o que foi atingido
- Feedback de rejeição anterior (se houver)
- Brand context (pilares de conteúdo, personas, tom de voz)

### Output do Claude (JSON estruturado)

```json
{
  "followers_target": 15000,
  "reach_target": 80000,
  "engagement_rate_target": 4.5,
  "post_frequency": 15,
  "strategic_context": "Mês de lançamento coleção outono — priorizar peças versáteis...",
  "content_priorities": ["Descoberta", "Brasilidade", "Transparência"]
}
```

### Aprovação

O operador vê as metas propostas em `/dashboard/goals`:
- **Aprovar** — metas entram em vigor para o próximo ciclo quinzenal
- **Editar** — ajusta valores e salva (feedback implícito para o próximo mês)

---

## 4. Workflow 6 — Pipeline Quinzenal Completo

### Fluxo geral

```
[Trigger] → [Config] → [Criar Cycle no DB]
    → BLOCO 1: Pesquisa + Métricas (Agent 1A + 1B)
    → BLOCO 2: Calendário Editorial (Agent 1C)
    → BLOCO 3: Estratégia + Revisão (Agent 2 + 2R, loop max 2x)
    → BLOCO 4: Copy Writer (Agent 3, loop por dia)
    → BLOCO 5: Geração de Imagem (Agent 4A, loop por dia)
    → BLOCO 6: Revisão de Qualidade (Agent 4B)
    → [Atualizar Cycle status → awaiting_approval]
    → [Email: Conteúdo pronto para revisão]
```

### BLOCO 1 — Pesquisa + Métricas

**Agent 1A (Análise de Métricas):**
- Input: últimos 60 dias de `meta_campaign_snapshots` + últimos 30 posts com performance
- Claude analisa: formatos que performaram melhor, melhores horários, pilares com mais engajamento
- Output: JSON com análise de performance

**Agent 1B (Contexto Externo):**
- Input: mês atual, datas comemorativas próximas 2 semanas, brand context
- Claude gera: datas relevantes, temas sazonais, oportunidades de conteúdo para o período
- Output: JSON com calendário de oportunidades

> Sem Perplexity por agora — Claude já tem conhecimento suficiente sobre datas brasileiras e tendências de moda. Pesquisa web pode ser adicionada depois.

### BLOCO 2 — Calendário Editorial (Agent 1C)

- Input: outputs de 1A + 1B + metas do mês (`monthly_goals`)
- Claude define: quais dias postar, qual pilar por dia, qual formato (carousel/collage)
- Output: array de ~7-8 slots

```json
[
  { "date": "2026-04-01", "pillar": "Descoberta", "format": "carousel", "theme_hint": "5 marcas de outono" },
  { "date": "2026-04-02", "pillar": "Transparência", "format": "collage", "theme_hint": "Como identificar tecido de qualidade" }
]
```

### BLOCO 3 — Estratégia + Revisão (Agent 2 + 2R)

**Agent 2 (Estrategista):**
- Input: calendário do 1C + metas + brand context
- Para cada dia: tema detalhado, persona-alvo, ângulo estratégico, referências visuais
- Output: plano editorial completo

**Agent 2R (Revisor Estratégico):**
- Input: plano do Agent 2 + metas
- Valida: coerência com metas, variedade de pilares, balance de formatos, sem temas repetidos
- Output: `approved: true` ou `approved: false` com motivos
- Se rejeitado → volta ao Agent 2 com feedback (max 2 iterações)

### BLOCO 4 — Copy Writer (Agent 3)

**Loop por dia** no calendário (~7-8 iterações):

- Input por dia: estratégia daquele dia + brand context + tom de voz
- Claude gera **3 ideias rankeadas**:
  - **Rank 1** — ideia principal recomendada
  - **Rank 2** — alternativa com ângulo diferente
  - **Rank 3** — fallback seguro (formato mais testado)
- Cada ideia contém: título, copy completo, hashtags, CTA, estrutura de slides (se carousel)
- Output: 3 registros em `generated_ideas` por dia com `recommendation_rank` 1, 2, 3

### BLOCO 5 — Geração de Imagem (Agent 4A)

**Loop por dia** — para cada ideia rank 1:

**Passo 1 — Claude gera 3 prompts distintos de imagem:**

| Variação | Abordagem |
|---|---|
| Variação 1 | Foto editorial — modelo em cenário brasileiro (praia, varanda, jardim), luz natural dourada, estilo Jacquemus |
| Variação 2 | Collage/moodboard — composição flat lay com texturas orgânicas (madeira, palha, cerâmica), paleta terracota/off-white |
| Variação 3 | Conceitual/minimalista — foco no produto/tema com fundo clean da paleta Modify, tipografia integrada |

Cada prompt inclui:
- Descrição detalhada da cena/composição
- Paleta de cores (referenciando hex da marca: #C97B4B, #F5F4EF, #2D2020)
- Estilo fotográfico (editorial, flat lay, conceitual)
- Negative prompt: sem rostos genéricos de IA, sem estética fast fashion, sem fundos brancos estéreis

**Passo 2 — 3 chamadas ao fal.ai (Flux.1 Pro):**
- Cada prompt → 1 imagem 1080x1080 (formato Instagram)

**Passo 3 — Salva em `image_variations`:**
- 3 registros por ideia com `variation_number` 1-3 e `prompt_used`

### BLOCO 6 — Revisão de Qualidade (Agent 4B)

- Input: copy + imagens geradas + brand guidelines
- Claude valida por ideia:
  - Tom adequado (amigável, sem jargões, sem fast fashion)
  - Paleta de cores das imagens compatível com marca
  - CTA presente e claro
  - Hashtags relevantes
  - Slide structure coerente (se carousel)
- Output: `quality_review` JSON salvo em cada `generated_idea`
- Calcula score de confiança (0-100) baseado nos critérios
- Não bloqueia — sinaliza problemas para o operador no dashboard

---

## 5. Ideias Extras e Fallbacks

- Agent 3 gera **3 ideias rankeadas por dia** (não apenas 1)
- No dashboard (`/dashboard/content`):
  - Rank 1 aparece em destaque
  - Ranks 2-3 ficam em seção colapsável "Alternativas"
- Se operador rejeitar rank 1, pode **promover** rank 2 ou 3 como principal
- Imagens são geradas apenas para rank 1 inicialmente
- Se rank 2/3 for promovida, a geração de imagem é disparada sob demanda

---

## 6. Regeneração e Aprimoramento

### Ações disponíveis no dashboard para cada ideia

| Ação | O que acontece |
|---|---|
| **Aprovar** | Ideia marcada como aprovada, pode ser promovida a post |
| **Rejeitar + Regenerar** | Feedback salvo → webhook dispara re-execução do Agent 3 (Copy) ou Agent 4A (Imagem) com feedback no prompt → nova versão, `iteration_count` +1 |
| **Aprimorar** | Operador edita copy/título diretamente no dashboard (sem re-passar pelo agente) — para ajustes finos |

### Contexto de regeneração

O agente recebe na re-execução:
- A ideia original que foi rejeitada
- O feedback do operador (categorias predefinidas + texto livre)
- Histórico de rejeições anteriores dessa ideia (se `iteration_count` > 1)
- Máximo 3 regenerações — depois alerta para intervenção manual

### Categorias de feedback predefinidas

Para ideias:
- "Tom inadequado"
- "Fora do pilar de conteúdo"
- "Tema repetido"
- "CTA fraco"
- "Copy muito longo/curto"

Para imagens:
- "Fora da paleta de cores"
- "Estética não combina com a marca"
- "Qualidade visual baixa"
- "Rosto genérico de IA"
- "Composição confusa"

---

## 7. Autonomia Progressiva

### Fase 1 — Aprendizado (semanas 1-6 / 2-3 ciclos)
- Todo conteúdo precisa de aprovação humana
- Cada aprovação/rejeição com feedback é salvo em `agent_feedback`
- Agentes recebem o histórico de feedback nos prompts

### Fase 2 — Confiança parcial (semanas 6-12)
- Agent 4B calcula score de confiança baseado em:
  - Taxa de aprovação dos últimos 3 ciclos
  - Quantidade de rejeições por tipo
- Conteúdo com score alto → marcado como `auto_approvable` no dashboard
- Operador ainda vê tudo, mas os de alta confiança vêm pré-aprovados

### Fase 3 — Autonomia (após 12 semanas)
- Conteúdo com score alto é auto-aprovado e promovido a post automaticamente
- Operador só revisa o que tem score médio/baixo
- Email diário com resumo do que foi auto-aprovado (pode reverter)

> Implementação: toda essa lógica vive no prompt do Agent 4B. Nas primeiras semanas ele só sinaliza. Conforme o histórico cresce, o prompt evolui para incluir poder de auto-aprovar. Sem mudança de código — só evolução de prompt.

---

## 8. Tratamento de Erros

### Erros de API (Claude/fal.ai)
- Cada chamada HTTP tem retry 3x com wait de 30s
- Se falhar após 3 tentativas, cycle status → `failed`
- Email de alerta enviado ao admin com o nó que falhou
- Re-execução manual do workflow retoma do início mas dados já salvos no DB são reutilizados

### Timeout
- Claude API: timeout 120s por chamada
- fal.ai: timeout 60s por imagem
- Workflow inteiro: sem timeout (n8n Cloud permite execuções longas)

---

## 9. Estimativa de Custo

### Por ciclo quinzenal (~8 posts)

| Componente | Estimativa |
|---|---|
| Blocos 1-3 (pesquisa + estratégia + revisão) | ~$0.15 |
| Bloco 4 (copy x 8 dias x 3 ranks) | ~$0.40 |
| Bloco 5 (prompts + 24 imagens via fal.ai) | ~$1.30 |
| Bloco 6 (revisão qualidade) | ~$0.10 |
| **Total por ciclo** | **~$2.00** |
| **Total mensal (2 ciclos + metas)** | **~$4.50** |

### Custos adicionais de regeneração
- ~$0.05 por regeneração de copy
- ~$0.20 por regeneração de imagem (3 variações)
- Estimativa: ~2-3 regenerações por ciclo = ~$0.50 extra

---

## 10. Tabelas do Banco de Dados

Todas já existem e estão aplicadas no Supabase:

| Tabela | Uso no pipeline |
|---|---|
| `monthly_goals` | Agent 0 escreve, Agents 1-4 leem |
| `content_cycles` | Workflow 6 cria, atualiza status e agent_outputs |
| `generated_ideas` | Agent 3 escreve, Agent 4B atualiza quality_review |
| `image_variations` | Agent 4A escreve |
| `agent_feedback` | Dashboard escreve (rejeições), Agents leem |
| `meta_campaign_snapshots` | Agent 1A lê (dados de performance) |
| `posts` | Promoção de ideia aprovada → post |
| `audit_log` | Todas as ações registradas |

---

## 11. APIs e Credenciais

| API | Endpoint | Auth |
|---|---|---|
| Anthropic (Claude) | `https://api.anthropic.com/v1/messages` | Header: `x-api-key` |
| fal.ai (Flux.1 Pro) | `https://queue.fal.run/fal-ai/flux-pro/v1.1` | Header: `Authorization: Key` |
| Supabase REST | `https://pzvfwhuwekpvfergvumq.supabase.co/rest/v1/` | Headers: `apikey` + `Authorization` |
| Resend | `https://api.resend.com/emails` | Header: `Authorization: Bearer` |

---

## 12. Referências

- Brand context: `modify_brand_context.md`
- Database schema: `supabase/migrations/001_initial_schema.sql` + `002_mcis_schema.sql`
- Workflows existentes (1-4): `n8n/workflows/`
- Frontend components: `src/components/content/`, `src/components/goals/`
- Server actions: `src/app/actions/`
