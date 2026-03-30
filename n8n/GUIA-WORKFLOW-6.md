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

---

## BLOCO 3 — Estratégia + Revisão (Agent 2 + 2R)

### Passo 10 — Agent 2 (Strategist)

1. Adicione **`HTTP Request`** → **`Claude: Agent 2 — Strategy`** conectado ao Save 1C Output
2. Configure:
   - **Method:** `POST`
   - **URL:** `https://api.anthropic.com/v1/messages`
   - **Headers:** `x-api-key`, `anthropic-version: 2023-06-01`, `content-type: application/json`
   - **JSON Body:**

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 8192,
  "system": "Você é o estrategista de conteúdo da Modify. Transforme o calendário editorial em um plano detalhado por dia com: theme, strategic_angle, key_message, visual_direction, content_hooks (2), cta_direction, references (2), avoid. Retorne EXCLUSIVAMENTE um JSON válido — array de objetos.",
  "messages": [{
    "role": "user",
    "content": "Calendário editorial:\n{{ JSON.stringify($('Parse 1C Response').item.json.agent_1c) }}\n\nMetas:\n{{ JSON.stringify($('Fetch Current Goals').item.json[0]) }}\n\nBrand context: {{ $('Config').item.json.brandContext }}\n\n{{ $json.rejectionFeedback ? 'FEEDBACK DA REVISÃO ANTERIOR (corrija estes pontos):\\n' + $json.rejectionFeedback : '' }}\n\nCrie o plano estratégico detalhado."
  }]
}
```
   - **Settings:** Retry 3x, Wait 30s, Timeout 120s

3. Adicione **`Code`** → **`Parse 2 Response`**

```javascript
const content = $input.first().json.content[0].text;
return [{ json: { agent_2: JSON.parse(content) } }];
```

4. Save output to `agent_outputs` key `agent_2`

### Passo 11 — Agent 2R (Strategic Reviewer)

1. Adicione **`HTTP Request`** → **`Claude: Agent 2R — Review`**
2. POST to Claude API:

```json
{
  "model": "claude-haiku-4-5-20251001",
  "max_tokens": 4096,
  "system": "Você é o revisor estratégico da Modify. Avalie o plano editorial contra as metas e marca. Retorne EXCLUSIVAMENTE JSON com: approved (boolean), overall_score, criteria_scores, strengths, issues (com severity/suggestion), reasons. Aprove se overall_score >= 3.5 e nenhum critério < 2.",
  "messages": [{
    "role": "user",
    "content": "Plano editorial do Agent 2:\n{{ JSON.stringify($('Parse 2 Response').item.json.agent_2) }}\n\nMetas:\n{{ JSON.stringify($('Fetch Current Goals').item.json[0]) }}\n\nIteração: {{ $json.iteration || 1 }} de 2\n\nAvalie o plano."
  }]
}
```

3. Adicione **`Code`** → **`Parse 2R Response`**

```javascript
const content = $input.first().json.content[0].text;
const review = JSON.parse(content);
return [{ json: { agent_2r: review, approved: review.approved } }];
```

4. Save output to `agent_outputs` key `agent_2r`

### Passo 12 — Loop de Aprovação (IF + Loop)

1. Adicione **`IF`** → **`Strategy Approved?`**
   - **Condition:** `{{ $input.first().json.approved }}` equals `true`

2. **Output TRUE** → continua para BLOCO 4

3. **Output FALSE** → Adicione **`Code`** → **`Prepare Retry`**

```javascript
const review = $input.first().json.agent_2r;
const iteration = ($json.iteration || 1) + 1;

if (iteration > 2) {
  // Max 2 iterações — continuar com a versão atual
  return [{ json: { ...review, approved: true, forcedApproval: true } }];
}

return [{
  json: {
    iteration,
    rejectionFeedback: JSON.stringify(review.issues)
  }
}];
```

4. Se `iteration > 2` → conecta ao Output TRUE (continua para BLOCO 4)
5. Se `iteration <= 2` → conecta de volta ao **`Claude: Agent 2 — Strategy`** (loop)

> **Importante:** No n8n, crie esta conexão arrastando a saída do Prepare Retry para a entrada do Agent 2. O n8n permite loops, mas cuidado com loops infinitos — o check `iteration > 2` garante no máximo 2 tentativas.

---

## Verificação do BLOCO 3

Teste o workflow até aqui:

1. ✅ `agent_outputs` contém `agent_2` (estratégia detalhada por dia)
2. ✅ `agent_outputs` contém `agent_2r` (revisão com scores)
3. ✅ Se rejeitado, Agent 2 recebeu feedback e gerou nova versão
4. ✅ Máximo 2 iterações do loop

> Salve o workflow antes de continuar para o BLOCO 4.

---

## BLOCO 4 — Copy Writer (Agent 3)

### Passo 13 — Extrair Calendário para Loop

1. Adicione **`Code`** → **`Extract Calendar Days`** conectado ao output TRUE do Strategy Approved
2. Cole:

```javascript
// Pega o calendário do agent_1c e a estratégia do agent_2
const agentOutputs = $('Save 2 Output').item.json;
const calendar = agentOutputs.agent_1c || [];
const strategy = agentOutputs.agent_2 || [];

// Retorna um item por dia para o loop
return calendar.map((day, index) => ({
  json: {
    ...day,
    strategy: strategy[index] || {},
    dayIndex: index
  }
}));
```

> Este nó transforma o array de dias em múltiplos items do n8n, permitindo que o próximo nó execute uma vez por dia.

### Passo 14 — Agent 3 (Copy Writer)

1. Adicione **`HTTP Request`** → **`Claude: Agent 3 — Copy`** conectado ao Extract Calendar Days
2. Configure:
   - **Method:** `POST`
   - **URL:** `https://api.anthropic.com/v1/messages`
   - **Headers:** `x-api-key`, `anthropic-version`, `content-type`
   - **JSON Body:**

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 8192,
  "system": "Você é o copy writer da Modify, marketplace de moda autoral brasileira. Crie 3 variações rankeadas de conteúdo para o dia fornecido. Retorne EXCLUSIVAMENTE JSON — array de 3 objetos com: recommendation_rank (1-3), title, copy (max 2200 chars, \\n\\n para parágrafos), hashtags (5-10, inclua #modifybr), cta, format (carousel|collage), content_pillar, target_persona, slide_structure (array de slides se carousel, [] se collage), approach_description.\n\nTom: amigável, claro, confiante. Humor sutil OK. Nunca: fast fashion, elitismo, hype. Português brasileiro natural.",
  "messages": [{
    "role": "user",
    "content": "Estratégia do dia:\n{{ JSON.stringify($json.strategy) }}\n\nCalendário:\nData: {{ $json.date }}\nPilar: {{ $json.pillar }}\nFormato: {{ $json.format }}\nPersona: {{ $json.target_persona }}\nTema: {{ $json.theme_hint }}\n\nBrand context: {{ $('Config').item.json.brandContext }}\n\nCrie 3 variações rankeadas."
  }]
}
```
   - **Settings:** Retry 3x, Wait 30s, Timeout 120s

> Este nó executa automaticamente uma vez por dia do calendário (~7-8 vezes) graças ao Split do passo anterior.

### Passo 15 — Parse + Save Ideas

1. Adicione **`Code`** → **`Parse & Format Ideas`**

```javascript
const response = $input.first().json;
const content = response.content[0].text;
const ideas = JSON.parse(content);
const cycleId = $('Create Cycle').item.json[0].id;
const scheduledDate = $('Extract Calendar Days').item.json.date;

// Formata para inserção no Supabase
return ideas.map(idea => ({
  json: {
    cycle_id: cycleId,
    scheduled_date: scheduledDate,
    recommendation_rank: idea.recommendation_rank,
    title: idea.title,
    copy: idea.copy,
    hashtags: idea.hashtags,
    cta: idea.cta,
    format: idea.format,
    content_pillar: idea.content_pillar,
    target_persona: idea.target_persona,
    slide_structure: idea.slide_structure || null,
    quality_review: null
  }
}));
```

2. Adicione **`HTTP Request`** → **`Save Ideas to Supabase`**
   - **Method:** `POST`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/generated_ideas`
   - **Headers:**
     - `apikey`, `Authorization`, `Content-Type: application/json`
     - `Prefer` = `return=representation`
   - **Batch:** ON — envia múltiplos items
   - **JSON Body:** `={{ JSON.stringify($input.all().map(i => i.json)) }}`

---

## Verificação do BLOCO 4

Teste o workflow:

1. ✅ `generated_ideas` tem ~21-24 rows (7-8 dias × 3 ranks)
2. ✅ Cada idea tem title, copy, hashtags, CTA preenchidos
3. ✅ `approval_status` = 'pending' para todas
4. ✅ `recommendation_rank` correto (1, 2, 3) para cada dia
5. ✅ `scheduled_date` corresponde ao calendário

> Salve o workflow antes de continuar para o BLOCO 5.

---

## BLOCO 5 — Geração de Imagem (Agent 4A + fal.ai)

### Passo 16 — Fetch Rank-1 Ideas

1. Adicione **`HTTP Request`** → **`Fetch Rank-1 Ideas`** conectado ao Save Ideas
2. Configure:
   - **Method:** `GET`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/generated_ideas`
   - **Headers:** apikey, Authorization
   - **Query Parameters:**
     - `cycle_id` = `=eq.{{ $('Create Cycle').item.json[0].id }}`
     - `recommendation_rank` = `eq.1`
     - `select` = `id,title,copy,format,content_pillar,target_persona,slide_structure,scheduled_date`

> Este nó retorna ~7-8 ideas (rank 1 de cada dia). O n8n trata cada item do array como um item separado para processar no loop.

### Passo 17 — Agent 4A (Image Prompter)

1. Adicione **`Code`** → **`Split Rank-1 Items`**

```javascript
const ideas = $input.first().json;
if (Array.isArray(ideas)) {
  return ideas.map(idea => ({ json: idea }));
}
return [{ json: ideas }];
```

2. Adicione **`HTTP Request`** → **`Claude: Agent 4A — Image Prompts`**
3. POST to Claude API:

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 4096,
  "system": "Você é o diretor de arte da Modify. Crie 3 prompts de imagem distintos para Flux.1 Pro.\n\nVariação 1: Editorial — foto em cenário brasileiro, luz dourada, Jacquemus-style\nVariação 2: Collage/moodboard — flat lay texturas orgânicas, paleta terracota/off-white\nVariação 3: Conceitual/minimalista — fundo clean, elemento central forte\n\nPaleta: #C97B4B (terracota), #F5F4EF (off-white), #2D2020 (marrom), #F5D5C0 (rosa)\n\nRetorne EXCLUSIVAMENTE JSON — array de 3 objetos com: variation_number (1-3), style, prompt (inglês, 80-150 palavras), negative_prompt, aspect_ratio (1:1), description_pt.",
  "messages": [{
    "role": "user",
    "content": "Idea:\nTítulo: {{ $json.title }}\nCopy: {{ $json.copy.substring(0, 500) }}\nFormato: {{ $json.format }}\nPilar: {{ $json.content_pillar }}\nPersona: {{ $json.target_persona }}\n\nCrie 3 prompts de imagem distintos."
  }]
}
```

4. Adicione **`Code`** → **`Parse Image Prompts`**

```javascript
const content = $input.first().json.content[0].text;
const prompts = JSON.parse(content);
const ideaId = $('Split Rank-1 Items').item.json.id;

return prompts.map(p => ({
  json: {
    ...p,
    idea_id: ideaId
  }
}));
```

### Passo 18 — Geração de Imagem (fal.ai)

1. Adicione **`HTTP Request`** → **`fal.ai: Generate Image`**
2. Configure:
   - **Method:** `POST`
   - **URL:** `https://queue.fal.run/fal-ai/flux-pro/v1.1`
   - **Headers:**
     - `Authorization` = `=Key {{ $('Config').item.json.falAiKey }}`
     - `Content-Type` = `application/json`
   - **JSON Body:**

```json
{
  "prompt": "{{ $json.prompt }}",
  "image_size": {
    "width": 1080,
    "height": 1080
  },
  "num_images": 1,
  "safety_tolerance": "2"
}
```
   - **Settings:** Retry 3x, Wait 30s, Timeout 60s

> Este nó executa 3 vezes por idea (uma por variação) graças ao Split de prompts.

### Passo 19 — Download + Upload para Supabase Storage

1. Adicione **`HTTP Request`** → **`Download Image from fal.ai`**
   - **Method:** `GET`
   - **URL:** `={{ $json.images[0].url }}`
   - **Response Format:** `File`

2. Adicione **`Code`** → **`Prepare Upload`**

```javascript
const ideaId = $('Parse Image Prompts').item.json.idea_id;
const variationNum = $('Parse Image Prompts').item.json.variation_number;
const filename = `${ideaId}_v${variationNum}_${Date.now()}.png`;

return [{
  json: {
    filename,
    ideaId,
    variationNum,
    uploadPath: `content-images/${filename}`
  },
  binary: $input.first().binary
}];
```

3. Adicione **`HTTP Request`** → **`Upload to Supabase Storage`**
   - **Method:** `POST`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/storage/v1/object/content-images/{{ $json.filename }}`
   - **Headers:**
     - `apikey` = `={{ $('Config').item.json.supabaseKey }}`
     - `Authorization` = `=Bearer {{ $('Config').item.json.supabaseKey }}`
     - `Content-Type` = `image/png`
   - **Body Content Type:** `Raw/Binary`
   - **Input Data Field Name:** `data` (o campo binário do download)

### Passo 20 — Save to image_variations

1. Adicione **`Code`** → **`Format Image Variation`**

```javascript
const config = $('Config').item.json;
const prompt = $('Parse Image Prompts').item.json;
const permanentUrl = `${config.supabaseUrl}/storage/v1/object/public/content-images/${$('Prepare Upload').item.json.filename}`;

return [{
  json: {
    idea_id: prompt.idea_id,
    variation_number: prompt.variation_number,
    image_url: permanentUrl,
    prompt_used: prompt.prompt,
    format: prompt.style === 'collage' ? 'collage' : (prompt.style === 'editorial' ? 'single_image' : 'single_image')
  }
}];
```

2. Adicione **`HTTP Request`** → **`Save Image Variation`**
   - **Method:** `POST`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/image_variations`
   - **Headers:** apikey, Authorization, Content-Type, `Prefer: return=representation`
   - **JSON Body:** `={{ JSON.stringify($json) }}`

---

## Verificação do BLOCO 5

Teste o workflow:

1. ✅ Imagens visíveis no bucket `content-images` do Supabase Storage
2. ✅ `image_variations` tem 3 rows por rank-1 idea (~21-24 total)
3. ✅ URLs são permanentes (formato `supabase.co/storage/v1/object/public/content-images/...`)
4. ✅ `prompt_used` preenchido em cada variation
5. ✅ `variation_number` correto (1, 2, 3)

> Salve o workflow antes de continuar para o BLOCO 6.

---

## BLOCO 6 — Revisão de Qualidade + Finalização (Agent 4B)

### Passo 21 — Fetch All Rank-1 Ideas + Images

1. Adicione **`HTTP Request`** → **`Fetch Ideas with Images`** conectado ao último nó do BLOCO 5
2. Configure:
   - **Method:** `GET`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/generated_ideas`
   - **Headers:** apikey, Authorization
   - **Query Parameters:**
     - `cycle_id` = `=eq.{{ $('Create Cycle').item.json[0].id }}`
     - `recommendation_rank` = `eq.1`
     - `select` = `id,title,copy,hashtags,cta,format,slide_structure,content_pillar,target_persona,image_variations(variation_number,prompt_used)`

> O `select` com `image_variations(...)` faz um join automático via relação FK no Supabase.

### Passo 22 — Agent 4B (Quality Reviewer)

1. Adicione **`HTTP Request`** → **`Claude: Agent 4B — Quality Review`**
2. POST to Claude API:

```json
{
  "model": "claude-haiku-4-5-20251001",
  "max_tokens": 8192,
  "system": "Você é o revisor de qualidade da Modify. Avalie todas as ideias rank-1 contra as diretrizes da marca.\n\nChecks (pontuação):\n- tone_appropriate: 15pts\n- palette_aligned: 10pts\n- cta_present: 10pts\n- hashtags_relevant: 5pts\n- copy_length_ok: 5pts\n- slide_structure_coherent: 15pts\n- pillar_aligned: 15pts\n- no_fast_fashion: 15pts\n- image_prompts_aligned: 10pts\n\nRetorne EXCLUSIVAMENTE JSON com: cycle_summary (total_ideas_reviewed, avg_confidence_score, auto_approvable_count, needs_review_count), reviews (array com idea_id, confidence_score, approved, auto_approvable, checks, issues, suggestions).\n\nauto_approvable = score >= 80. approved = score >= 60.\nFase 1: NUNCA defina auto_approvable como true.",
  "messages": [{
    "role": "user",
    "content": "Ideas rank-1 com image prompts:\n{{ JSON.stringify($('Fetch Ideas with Images').item.json) }}\n\nMetas:\n{{ JSON.stringify($('Fetch Current Goals').item.json[0]) }}\n\nRevise todas as ideias."
  }]
}
```
   - **Settings:** Retry 3x, Wait 30s, Timeout 120s

3. Adicione **`Code`** → **`Parse Quality Review`**

```javascript
const content = $input.first().json.content[0].text;
const review = JSON.parse(content);

// Retorna um item por review para o loop de update
return review.reviews.map(r => ({
  json: r
}));
```

### Passo 23 — Update Quality Review em cada Idea

1. Adicione **`HTTP Request`** → **`Update Idea Quality Review`**
   - **Method:** `PATCH`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/generated_ideas`
   - **Headers:** apikey, Authorization, Content-Type
   - **Query:** `id` = `=eq.{{ $json.idea_id }}`
   - **JSON Body:**

```json
{
  "quality_review": {
    "confidence_score": {{ $json.confidence_score }},
    "approved": {{ $json.approved }},
    "auto_approvable": {{ $json.auto_approvable }},
    "checks": {{ JSON.stringify($json.checks) }},
    "issues": {{ JSON.stringify($json.issues) }},
    "suggestions": {{ JSON.stringify($json.suggestions) }}
  }
}
```

### Passo 24 — Finalizar Cycle

1. Adicione **`HTTP Request`** → **`Update Cycle Status`**
   - **Method:** `PATCH`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/content_cycles`
   - **Headers:** apikey, Authorization, Content-Type
   - **Query:** `id` = `=eq.{{ $('Create Cycle').item.json[0].id }}`
   - **JSON Body:** `{"status": "awaiting_approval"}`

### Passo 25 — Email: Content Ready

1. Adicione **`HTTP Request`** → **`Email: Content Ready`**
   - **Method:** `POST`
   - **URL:** `https://api.resend.com/emails`
   - **Headers:** `Authorization: Bearer {{ $('Config').item.json.resendKey }}`, Content-Type
   - **JSON Body:**

```json
{
  "from": "{{ $('Config').item.json.resendFrom }}",
  "to": "{{ $('Config').item.json.adminEmail }}",
  "subject": "Modify — Conteúdo quinzenal pronto para revisão ✨",
  "html": "<h2>Conteúdo gerado com sucesso!</h2><p>O pipeline quinzenal finalizou. Foram geradas ideias para {{ $('Config').item.json.cycleStart }} a {{ $('Config').item.json.cycleEnd }}.</p><p><strong>Próximo passo:</strong> Revise e aprove o conteúdo no dashboard.</p><p><a href='https://modify-marketing.vercel.app/dashboard/content' style='background:#C97B4B;color:white;padding:12px 24px;text-decoration:none;border-radius:8px;display:inline-block;margin-top:12px'>Revisar Conteúdo →</a></p>"
}
```

---

## Verificação Final — Workflow 6 Completo

Teste o workflow completo (Test Workflow):

1. ✅ `content_cycles` status = `awaiting_approval`
2. ✅ `generated_ideas` ~24 rows com 3 ranks por dia
3. ✅ Todas rank-1 ideas têm `quality_review` com `confidence_score`
4. ✅ `image_variations` ~24 rows (3 variações por rank-1 idea)
5. ✅ Imagens no bucket `content-images` do Supabase Storage
6. ✅ Email recebido com link para dashboard
7. ✅ Dashboard `/dashboard/content` mostra o conteúdo gerado

---

## Ativar o Workflow

Quando tudo funcionar:
1. Clique **`Save`**
2. Toggle **`Active`** para ON
3. O workflow executará automaticamente nas segundas das semanas 1 e 3, 6h
