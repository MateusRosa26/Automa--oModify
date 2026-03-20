# Guia — Workflow [7] Regeneração (Webhook)

> Abra `modify.app.n8n.cloud` no navegador e siga cada etapa na ordem.

---

## Visão Geral

```
[Webhook] → [Config] → [IF: action?]
    → regenerate_copy: [Fetch idea + feedback] → [Claude: Agent 3] → [Update idea]
    → regenerate_image: [Fetch image + idea + feedback] → [Claude: 4A] → [fal.ai x3] → [Upload] → [Update images]
    → generate_images: [Fetch idea] → [Claude: 4A] → [fal.ai x3] → [Upload] → [Insert images]
```

**Trigger:** Webhook POST `/content-regenerate`
**Objetivo:** Regenerar copy ou imagens sob demanda quando o operador rejeita conteúdo no dashboard.

---

## Passo 1 — Criar Workflow

1. Clique **`+ Add workflow`**
2. Renomeie para **`[7] Content Regeneration`**

---

## Passo 2 — Webhook Trigger

1. No canvas, adicione **`Webhook`** (não Schedule Trigger)
2. Configure:
   - **HTTP Method:** `POST`
   - **Path:** `content-regenerate`
   - **Authentication:** `Header Auth`
     - **Header Name:** `x-webhook-secret`
     - **Header Value:** (definir nas credentials do n8n — mesmo valor do `.env` `N8N_WEBHOOK_SECRET`)
   - **Response Mode:** `When Last Node Finishes`
   - **Response Code:** `200`

> **URLs do webhook:**
> - Test: `https://modify.app.n8n.cloud/webhook-test/content-regenerate`
> - Production: `https://modify.app.n8n.cloud/webhook/content-regenerate`

---

## Passo 3 — Config (Code Node)

1. Adicione **`Code`** → **`Config`**
2. Cole (mesmo padrão dos outros workflows):

```javascript
return [{
  json: {
    supabaseUrl: 'https://pzvfwhuwekpvfergvumq.supabase.co',
    supabaseKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6dmZ3aHV3ZWtwdmZlcmd2dW1xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzQwODA0OCwiZXhwIjoyMDg4OTg0MDQ4fQ.RKGLUZDtiaaFNCPUub47GtGLu9bpS41fFhldbT5hy6E',
    anthropicKey: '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',
    falAiKey: '5db6513e-77a8-4050-858b-594614eba3a0:c8a41af61ef77208e5f3d07247ba3149',
    action: $input.first().json.body.action,
    entityId: $input.first().json.body.entity_id,
    feedbackType: $input.first().json.body.feedback_type,
    feedbackNotes: $input.first().json.body.feedback_notes || '',
    brandContext: 'Modify: marketplace curado de moda autoral brasileira. Pilares: Transparência, Descoberta, Confiança, Comunidade, Lifestyle consciente, Brasilidade. Tom: amigável, claro, confiante. Paleta: Terracota (#C97B4B), Off-white (#F5F4EF), Marrom escuro (#2D2020), Rosa claro (#F5D5C0).'
  }
}];
```

---

## Passo 4 — Router (Switch Node)

1. Adicione **`Switch`** → **`Route by Action`**
2. Configure 3 outputs:
   - **Output 0:** `{{ $json.action }}` equals `regenerate_copy`
   - **Output 1:** `{{ $json.action }}` equals `regenerate_image`
   - **Output 2:** `{{ $json.action }}` equals `generate_images`

---

## Passo 5 — Branch: regenerate_copy

### 5.1 — Fetch Idea + Feedback History

1. Adicione **`HTTP Request`** → **`Fetch Idea`** (Output 0 do Switch)
   - GET `{{ $('Config').item.json.supabaseUrl }}/rest/v1/generated_ideas`
   - Query: `id=eq.{{ $('Config').item.json.entityId }}`, `select=*`

2. Adicione **`HTTP Request`** → **`Fetch Feedback History`**
   - GET `{{ $('Config').item.json.supabaseUrl }}/rest/v1/agent_feedback`
   - Query: `entity_id=eq.{{ $('Config').item.json.entityId }}`, `order=created_at.desc`, `limit=5`

3. Adicione **`Merge`** para combinar

### 5.2 — Claude: Regenerate Copy (Agent 3)

1. Adicione **`HTTP Request`** → **`Claude: Regen Copy`**
2. POST to Claude API:

```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 8192,
  "system": "Você é o copy writer da Modify. Regenere o conteúdo baseado no feedback. Mantenha o que estava bom, corrija os problemas apontados. Retorne EXCLUSIVAMENTE JSON — array de 3 objetos rankeados com: recommendation_rank, title, copy, hashtags, cta, format, content_pillar, target_persona, slide_structure, approach_description.",
  "messages": [{
    "role": "user",
    "content": "Ideia original:\n{{ JSON.stringify($input.first().json) }}\n\nFeedback do operador:\nTipo: {{ $('Config').item.json.feedbackType.join(', ') }}\nNotas: {{ $('Config').item.json.feedbackNotes }}\n\nHistórico de feedback:\n{{ JSON.stringify($input.last().json) }}\n\nBrand context: {{ $('Config').item.json.brandContext }}\n\nRegere 3 variações corrigidas."
  }]
}
```

### 5.3 — Parse + Update Idea

1. Adicione **`Code`** → **`Parse Regen Response`**

```javascript
const content = $input.first().json.content[0].text;
const ideas = JSON.parse(content);
const rank1 = ideas.find(i => i.recommendation_rank === 1) || ideas[0];

return [{
  json: {
    title: rank1.title,
    copy: rank1.copy,
    hashtags: rank1.hashtags,
    cta: rank1.cta,
    slide_structure: rank1.slide_structure,
    iteration_count: ($('Fetch Idea').item.json[0].iteration_count || 0) + 1,
    approval_status: 'pending',
    rejection_reasons: [],
    rejection_notes: null
  }
}];
```

2. Adicione **`HTTP Request`** → **`Update Idea`**
   - PATCH `generated_ideas` where `id=eq.{{ $('Config').item.json.entityId }}`
   - JSON Body: `={{ JSON.stringify($json) }}`

---

## Passo 6 — Branch: regenerate_image

### 6.1 — Fetch Image + Parent Idea

1. Adicione **`HTTP Request`** → **`Fetch Image Variation`** (Output 1 do Switch)
   - GET `image_variations` where `id=eq.{{ $('Config').item.json.entityId }}`

2. Adicione **`HTTP Request`** → **`Fetch Parent Idea`**
   - GET `generated_ideas` where `id=eq.{{ $('Fetch Image Variation').item.json[0].idea_id }}`

### 6.2 — Claude: New Image Prompts (Agent 4A)

1. Adicione **`HTTP Request`** → **`Claude: Regen Image Prompts`**
2. POST com Agent 4A prompt + feedback

### 6.3 — fal.ai x3 + Upload + Update

1. Mesmo padrão do BLOCO 5 do Workflow 6:
   - Parse 3 prompts → fal.ai x3 → Download → Upload Supabase Storage
   - **`HTTP Request`** → PATCH `image_variations` com novas URLs e `iteration_count + 1`

---

## Passo 7 — Branch: generate_images

### 7.1 — Fetch Idea (rank 2/3 promovida)

1. Adicione **`HTTP Request`** → **`Fetch Promoted Idea`** (Output 2 do Switch)
   - GET `generated_ideas` where `id=eq.{{ $('Config').item.json.entityId }}`

### 7.2 — Gerar Imagens (mesmo fluxo do BLOCO 5)

1. Claude: Agent 4A gera 3 prompts
2. fal.ai x3 → Download → Upload Supabase Storage
3. **INSERT** em `image_variations` (não PATCH — são novas imagens)

---

## Passo 8 — Testar

### Test regenerate_copy:

```bash
curl -X POST https://modify.app.n8n.cloud/webhook-test/content-regenerate \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_SECRET" \
  -d '{"action":"regenerate_copy","entity_id":"IDEA_UUID","feedback_type":["tom inadequado"],"feedback_notes":"Mais descontraído"}'
```

### Test regenerate_image:

```bash
curl -X POST https://modify.app.n8n.cloud/webhook-test/content-regenerate \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_SECRET" \
  -d '{"action":"regenerate_image","entity_id":"IMAGE_UUID","feedback_type":["fora da paleta"],"feedback_notes":"Mais terracota"}'
```

### Test generate_images:

```bash
curl -X POST https://modify.app.n8n.cloud/webhook-test/content-regenerate \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_SECRET" \
  -d '{"action":"generate_images","entity_id":"IDEA_UUID","feedback_type":[],"feedback_notes":""}'
```

**Verificar para cada teste:**
- ✅ Idea/image atualizada no Supabase
- ✅ `iteration_count` incrementado
- ✅ Novas imagens no Storage (para regen image / generate)
- ✅ Webhook retorna 200

---

## Passo 9 — Ativar

1. Clique **`Save`**
2. Toggle **`Active`** para ON
3. Copie a **Production URL** do webhook: `https://modify.app.n8n.cloud/webhook/content-regenerate`
4. Configure no Vercel: `N8N_REGENERATION_WEBHOOK_URL=https://modify.app.n8n.cloud/webhook/content-regenerate`
