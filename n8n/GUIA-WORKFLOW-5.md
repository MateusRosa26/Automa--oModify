# Guia — Workflow [5] Metas Mensais

> Abra `modify.app.n8n.cloud` no navegador e siga cada etapa na ordem.

---

## Visão Geral

```
[Schedule Trigger] → [Config] → [Fetch Historical Data] → [Claude: Propose Goals] → [Save to monthly_goals] → [Send Email Notification]
```

**Trigger:** 1° dia útil do mês, 7h (São Paulo)
**Objetivo:** Agent 0 analisa métricas e propõe metas mensais para aprovação no dashboard.

---

## Passo 1 — Criar Workflow

1. Clique **`+ Add workflow`**
2. Renomeie para **`[5] Monthly Goals`**

---

## Passo 2 — Schedule Trigger

1. No canvas, clique no nó **`+`** → busque **`Schedule Trigger`**
2. Configure:
   - **Trigger Interval:** `Cron`
   - **Expression:** `0 7 1-7 * 1-5` (7h, dias 1-7 do mês, seg-sex — pega o 1° dia útil)
   - **Timezone:** `America/Sao_Paulo`
3. Renomeie o nó para **`Schedule Trigger`**

---

## Passo 3 — Config (Code Node)

1. Adicione um nó **`Code`** conectado ao trigger
2. Renomeie para **`Config`**
3. Cole o código:

```javascript
return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    anthropicKey: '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',
    resendKey: 're_Q5ghT7bm_76WQfEN6XxKgNif9s1Z7KPXY',
    resendFrom: 'reports@seudominio.com',
    adminEmail: 'mateus@modify.com.br',
    currentMonth: new Date().toISOString().slice(0, 7),
    brandContext: `Modify: marketplace curado de moda autoral brasileira. Pilares: Transparência, Descoberta, Confiança, Comunidade, Lifestyle consciente, Brasilidade. Tom: amigável, claro, confiante. Personas: Consciente Criativa (25-35), Profissional Autêntica (30-45), Prático Exigente (28-42). Canal: Instagram @modifybr.`
  }
}];
```

---

## Passo 4 — Fetch Historical Data (HTTP Request)

> Busca métricas dos últimos 60 dias + metas do mês anterior.

1. Adicione um nó **`HTTP Request`** conectado ao Config
2. Renomeie para **`Fetch Metrics 60d`**
3. Configure:
   - **Method:** `GET`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/meta_campaign_snapshots`
   - **Send Headers:** ON
     - `apikey` = `={{ $('Config').item.json.supabaseKey }}`
     - `Authorization` = `=Bearer {{ $('Config').item.json.supabaseKey }}`
   - **Send Query Parameters:** ON
     - `date` = `=gte.{{ $now.minus({days: 60}).toFormat('yyyy-MM-dd') }}`
     - `select` = `campaign_name,date,spend,reach,impressions,clicks,conversions,cpm,cpc`
     - `order` = `date.desc`

4. Adicione outro nó **`HTTP Request`** conectado ao Config (em paralelo)
5. Renomeie para **`Fetch Last Month Goals`**
6. Configure:
   - **Method:** `GET`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/monthly_goals`
   - **Send Headers:** ON (mesmos headers)
   - **Send Query Parameters:** ON
     - `order` = `month.desc`
     - `limit` = `1`

7. Adicione um nó **`Merge`** para juntar os dois outputs
   - **Mode:** `Combine`
   - **Combination Mode:** `Merge By Position`

---

## Passo 5 — Claude: Propose Goals (HTTP Request)

1. Adicione um nó **`HTTP Request`** conectado ao Merge
2. Renomeie para **`Claude: Agent 0 — Goals`**
3. Configure:
   - **Method:** `POST`
   - **URL:** `https://api.anthropic.com/v1/messages`
   - **Send Headers:** ON
     - `x-api-key` = `={{ $('Config').item.json.anthropicKey }}`
     - `anthropic-version` = `2023-06-01`
     - `content-type` = `application/json`
   - **Body Content Type:** `JSON`
   - **Specify Body:** `Using JSON`
   - **JSON:**

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 4096,
  "system": "Você é o estrategista de metas mensais da Modify, um marketplace brasileiro de moda autoral independente. Analise os dados históricos fornecidos e proponha metas mensais realistas.\n\nBrand context: {{ $('Config').item.json.brandContext }}\n\nRetorne EXCLUSIVAMENTE um JSON válido com: followers_target (int), reach_target (int), engagement_rate_target (decimal), post_frequency (int), strategic_context (string 2-4 frases), content_priorities (array de 3 pilares).\n\nPilares válidos: Transparência, Descoberta, Confiança, Comunidade, Lifestyle consciente, Brasilidade.",
  "messages": [
    {
      "role": "user",
      "content": "Mês corrente: {{ $('Config').item.json.currentMonth }}\n\nMétricas dos últimos 60 dias:\n{{ JSON.stringify($input.first().json) }}\n\nMetas do mês anterior:\n{{ JSON.stringify($input.last().json) }}\n\nProponha as metas para o mês corrente."
    }
  ]
}
```

   - **Settings:**
     - Retry On Fail: ON
     - Max Tries: 3
     - Wait Between Tries: 30000ms
     - Timeout: 120000ms

---

## Passo 6 — Parse Response (Code Node)

1. Adicione um nó **`Code`** conectado ao Claude
2. Renomeie para **`Parse Goals Response`**
3. Cole:

```javascript
const response = $input.first().json;
const content = response.content[0].text;

// Parse JSON da resposta do Claude
const goals = JSON.parse(content);

return [{
  json: {
    month: $('Config').item.json.currentMonth,
    ...goals
  }
}];
```

---

## Passo 7 — Save to monthly_goals (HTTP Request)

1. Adicione um nó **`HTTP Request`** conectado ao Parse
2. Renomeie para **`Save Goals to Supabase`**
3. Configure:
   - **Method:** `POST`
   - **URL:** `={{ $('Config').item.json.supabaseUrl }}/rest/v1/monthly_goals`
   - **Send Headers:** ON
     - `apikey` = `={{ $('Config').item.json.supabaseKey }}`
     - `Authorization` = `=Bearer {{ $('Config').item.json.supabaseKey }}`
     - `Content-Type` = `application/json`
     - `Prefer` = `resolution=merge-duplicates`
   - **Send Query Parameters:** ON
     - `on_conflict` = `month`
   - **Body Content Type:** `JSON`
   - **JSON:** `={{ JSON.stringify($input.first().json) }}`

---

## Passo 8 — Send Email Notification (HTTP Request)

1. Adicione um nó **`HTTP Request`** conectado ao Save
2. Renomeie para **`Email: Goals Ready`**
3. Configure:
   - **Method:** `POST`
   - **URL:** `https://api.resend.com/emails`
   - **Send Headers:** ON
     - `Authorization` = `=Bearer {{ $('Config').item.json.resendKey }}`
     - `Content-Type` = `application/json`
   - **Body Content Type:** `JSON`
   - **JSON:**

```json
{
  "from": "{{ $('Config').item.json.resendFrom }}",
  "to": "{{ $('Config').item.json.adminEmail }}",
  "subject": "Modify — Metas de {{ $('Config').item.json.currentMonth }} prontas para revisão",
  "html": "<h2>Metas mensais propostas</h2><p>O Agent 0 gerou as metas para {{ $('Config').item.json.currentMonth }}.</p><p>Acesse o dashboard para revisar e aprovar:</p><p><a href='https://modify-marketing.vercel.app/dashboard/goals'>Revisar Metas →</a></p>"
}
```

---

## Passo 9 — Testar

1. Clique **`Test Workflow`** (botão no topo)
2. Verifique:
   - ✅ Node Claude retorna JSON válido com goals
   - ✅ Goals salvos na tabela `monthly_goals` no Supabase
   - ✅ Email recebido na caixa de entrada
3. Confirme no dashboard `/dashboard/goals` que as metas aparecem

---

## Passo 10 — Ativar

Quando tudo funcionar:
1. Clique **`Save`**
2. Toggle **`Active`** para ON (canto superior direito)
3. O workflow executará automaticamente no 1° dia útil de cada mês às 7h
