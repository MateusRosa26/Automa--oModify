# Guia — Workflow [6] Pipeline Quinzenal

> Abra `modify.app.n8n.cloud` no navegador e siga cada etapa na ordem.
> Este é o workflow principal — será construído incrementalmente por blocos.

---

## Visão Geral Completa

```
[Schedule Trigger] → [Config] → [Goals Guard] → [Create Cycle]
    → BLOCO 1-2: [Fetch Metrics] → [Agent 1A] → [Agent 1B] → [Agent 1C]
    → BLOCO 3: [Agent 2] ↔ [Agent 2R] (loop max 2x)
    → BLOCO 4: [Loop por dia] → [Agent 3] → [Save Ideas]
    → BLOCO 5: [Loop rank-1] → [Agent 4A] → [fal.ai x3] → [Upload Storage] → [Save Images]
    → BLOCO 6: [Agent 4B] → [Update Cycle] → [Email]
```

**Trigger:** Segundas-feiras, semanas 1 e 3, 6h (São Paulo)
**Objetivo:** Pipeline completo de geração de conteúdo quinzenal.

---

## BLOCO 0 — Base (Trigger + Config + Guard + Cycle)

### Passo 1 — Criar Workflow

1. Clique **`+ Add workflow`**
2. Renomeie para **`[6] Biweekly Content Pipeline`**

### Passo 2 — Schedule Trigger

1. Adicione **`Schedule Trigger`**
2. Configure:
   - **Trigger Interval:** `Cron`
   - **Expression:** `0 6 * * 1` (6h, toda segunda-feira)
   - **Timezone:** `America/Sao_Paulo`

> O cron roda toda segunda. O Config node calcula se é semana 1 ou 3 e para se não for.

### Passo 3 — Config (Code Node)

1. Adicione **`Code`** → renomeie para **`Config`**
2. Cole:

```javascript
const now = new Date();
const dayOfMonth = now.getDate();
const weekOfMonth = Math.ceil(dayOfMonth / 7);

// Só executa nas semanas 1 e 3
if (weekOfMonth !== 1 && weekOfMonth !== 3) {
  throw new Error('Não é semana 1 ou 3 — pulando execução');
}

const cycleStart = now.toISOString().slice(0, 10);
const cycleEnd = new Date(now.getTime() + 13 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    anthropicKey: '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',
    falAiKey: '5db6513e-77a8-4050-858b-594614eba3a0:c8a41af61ef77208e5f3d07247ba3149',
    resendKey: 're_Q5ghT7bm_76WQfEN6XxKgNif9s1Z7KPXY',
    resendFrom: 'reports@seudominio.com',
    adminEmail: 'mateus@modify.com.br',
    currentMonth: now.toISOString().slice(0, 7),
    cycleStart,
    cycleEnd,
    brandContext: `Modify: marketplace curado de moda autoral brasileira. Pilares: Transparência, Descoberta, Confiança, Comunidade, Lifestyle consciente, Brasilidade. Tom: amigável, claro, confiante. Paleta: Terracota (#C97B4B), Off-white (#F5F4EF), Marrom escuro (#2D2020), Rosa claro (#F5D5C0). Estética: brasilidade contemporânea, minimalismo com calor humano. Personas: Consciente Criativa (25-35), Profissional Autêntica (30-45), Prático Exigente (28-42). Canal: Instagram @modifybr. Referências: Jacquemus, Rhode, Loja Três. Nunca: fast fashion, elitista, hype consumista.`
  }
}];
```

### Passo 4 — Goals Guard

1. Adicione **`HTTP Request`** → renomeie para **`Fetch Current Goals`**
2. Configure:
   - **Method:** `GET`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/monthly_goals`
   - **Headers:**
     - `apikey` = `={{ $('Config').item.json.supabaseKey }}`
     - `Authorization` = `=Bearer {{ $('Config').item.json.supabaseKey }}`
   - **Query Parameters:**
     - `month` = `=eq.{{ $('Config').item.json.currentMonth }}`
     - `limit` = `1`

3. Adicione **`IF`** → renomeie para **`Goals Exist?`**
   - **Condition:** `{{ $input.first().json.length }}` `is not empty`

4. **Output FALSE** → Adicione **`HTTP Request`** para enviar email de alerta:
   - Renomeie para **`Alert: No Goals`**
   - POST para Resend com subject "Modify — Nenhuma meta definida para o mês"
   - Depois adicione **`Stop and Error`** node

5. **Output TRUE** → continua para Create Cycle

### Passo 5 — Create Cycle

1. Adicione **`HTTP Request`** → renomeie para **`Create Cycle`**
2. Configure:
   - **Method:** `POST`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/content_cycles`
   - **Headers:**
     - `apikey`, `Authorization`, `Content-Type: application/json`
     - `Prefer` = `return=representation`
   - **JSON Body:**

```json
{
  "cycle_start": "{{ $('Config').item.json.cycleStart }}",
  "cycle_end": "{{ $('Config').item.json.cycleEnd }}",
  "goal_id": "{{ $('Fetch Current Goals').item.json[0].id }}",
  "status": "running",
  "agent_outputs": {}
}
```

> O `Prefer: return=representation` faz o Supabase retornar o registro criado com o `id`.

---

## BLOCO 1 — Pesquisa (Agents 1A + 1B)

### Passo 6 — Fetch Metrics 60d

1. Adicione **`HTTP Request`** conectado ao Create Cycle → **`Fetch Metrics 60d`**
2. GET `meta_campaign_snapshots` dos últimos 60 dias (mesmo padrão do Workflow 5)

### Passo 7 — Agent 1A (Metrics Analysis)

1. Adicione **`HTTP Request`** → **`Claude: Agent 1A — Metrics`**
2. Configure:
   - **Method:** `POST`
   - **URL:** `https://api.anthropic.com/v1/messages`
   - **Headers:** `x-api-key`, `anthropic-version: 2023-06-01`, `content-type: application/json`
   - **JSON Body:**

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 4096,
  "system": "Você é o analista de métricas da Modify. Analise dados de campanhas Meta Ads e extraia insights acionáveis. Retorne EXCLUSIVAMENTE JSON válido com: period_summary (totais), top_campaigns (max 3), trends (3-5), content_recommendations (3-5), alerts.",
  "messages": [{
    "role": "user",
    "content": "Dados de campanha dos últimos 60 dias:\n{{ JSON.stringify($('Fetch Metrics 60d').item.json) }}\n\nMetas do mês:\n{{ JSON.stringify($('Fetch Current Goals').item.json[0]) }}\n\nAnalise e gere insights."
  }]
}
```
   - **Settings:** Retry 3x, Wait 30s, Timeout 120s

3. Adicione **`Code`** → **`Parse 1A Response`**

```javascript
const content = $input.first().json.content[0].text;
return [{ json: { agent_1a: JSON.parse(content) } }];
```

4. Adicione **`HTTP Request`** → **`Save 1A Output`**
   - **Method:** `PATCH`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/content_cycles`
   - **Headers:** apikey, Authorization, Content-Type
   - **Query:** `id` = `=eq.{{ $('Create Cycle').item.json[0].id }}`
   - **JSON Body:** `={"agent_outputs": {{ JSON.stringify({...$('Create Cycle').item.json[0].agent_outputs, ...{ agent_1a: $input.first().json.agent_1a }}) }} }`

### Passo 8 — Agent 1B (External Context)

1. Adicione **`HTTP Request`** → **`Claude: Agent 1B — Context`** (pode rodar em paralelo com 1A)
2. POST to Claude API com Agent 1B prompt:

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 4096,
  "system": "Você é o pesquisador de contexto externo da Modify. Identifique oportunidades de conteúdo baseadas em datas e sazonalidade para as próximas 2 semanas. Retorne EXCLUSIVAMENTE JSON válido com: period, seasonal_context, dates (3-5), trends (2-3), avoid.",
  "messages": [{
    "role": "user",
    "content": "Período: {{ $('Config').item.json.cycleStart }} a {{ $('Config').item.json.cycleEnd }}\n\nBrand context: {{ $('Config').item.json.brandContext }}\n\nIdentifique oportunidades."
  }]
}
```

3. Parse + Save output (mesmo padrão do 1A, salvando key `agent_1b`)

---

## BLOCO 2 — Calendário Editorial (Agent 1C)

### Passo 9 — Agent 1C

1. Adicione **`Merge`** para combinar outputs de 1A e 1B
2. Adicione **`HTTP Request`** → **`Claude: Agent 1C — Calendar`**
3. POST to Claude API:

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 4096,
  "system": "Você é o planejador editorial da Modify. Defina o calendário de publicações para as próximas 2 semanas. Retorne EXCLUSIVAMENTE um JSON válido — array de 7-8 objetos com: date, day_of_week, pillar, format (carousel|collage), theme_hint, target_persona, reasoning.",
  "messages": [{
    "role": "user",
    "content": "Análise de métricas (Agent 1A):\n{{ JSON.stringify($input.first().json.agent_1a) }}\n\nContexto externo (Agent 1B):\n{{ JSON.stringify($input.last().json.agent_1b) }}\n\nMetas do mês:\n{{ JSON.stringify($('Fetch Current Goals').item.json[0]) }}\n\nPeriodo: {{ $('Config').item.json.cycleStart }} a {{ $('Config').item.json.cycleEnd }}\n\nCrie o calendário editorial."
  }]
}
```

4. Parse + Save output (key `agent_1c`)

---

## Verificação do BLOCO 1-2

Depois de construir os nós acima, teste clicando **`Test Workflow`**:

1. ✅ `content_cycles` tem nova row com status `running`
2. ✅ `agent_outputs` contém keys `agent_1a`, `agent_1b`, `agent_1c`
3. ✅ Calendar array tem ~7-8 slots com dates, pillars, formats
4. ✅ Todos os nós executaram sem erro (verde)

> Salve o workflow antes de continuar para o BLOCO 3.
