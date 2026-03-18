# MCIS Agent Pipeline — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement 3 n8n workflows (Monthly Goals, Biweekly Pipeline, Regeneration) with 8 AI agents using Claude Sonnet 4 + Flux.1 Pro for automated content generation.

**Architecture:** Each agent is a block of n8n nodes (Config → HTTP Request to Claude API → Parse Response → Save to Supabase). Workflows are created in n8n UI following step-by-step guides. Prompt templates are stored as files in the repo for version control. A small DB migration adds missing columns and storage bucket.

**Tech Stack:** n8n Cloud + Claude Sonnet 4 (Anthropic API) + Flux.1 Pro (fal.ai) + Supabase + Resend

**Spec:** `docs/superpowers/specs/2026-03-18-mcis-agent-pipeline-design.md`

### Shared n8n Configuration — All HTTP Request Nodes

**Claude API headers (every Agent node):**
- Method: `POST`
- URL: `https://api.anthropic.com/v1/messages`
- Headers: `x-api-key: {{API_KEY}}`, `anthropic-version: 2023-06-01`, `content-type: application/json`
- Body: `{ "model": "claude-sonnet-4-20250514", "max_tokens": 4096, "system": "PROMPT", "messages": [{"role": "user", "content": "INPUT"}] }`
- Settings: Retry On Fail = on, Max Tries = 3, Wait = 30000ms, Timeout = 120000ms

**Supabase REST headers (every Supabase node):**
- Headers: `apikey: {{SUPABASE_KEY}}`, `Authorization: Bearer {{SUPABASE_KEY}}`, `Content-Type: application/json`

**fal.ai headers (image generation nodes):**
- Method: `POST`
- URL: `https://queue.fal.run/fal-ai/flux-pro/v1.1`
- Headers: `Authorization: Key {{FAL_AI_KEY}}`, `Content-Type: application/json`
- Settings: Retry On Fail = on, Max Tries = 3, Wait = 30000ms, Timeout = 60000ms

> All API keys are stored in the Config Code node of each workflow. Never hardcode keys in HTTP Request nodes directly.

---

## File Map

| File | Responsibility |
|---|---|
| `supabase/migrations/003_mcis_pipeline_additions.sql` | DB migration: updated_at on cycles, max iteration checks, storage bucket |
| `n8n/prompts/agent-0-monthly-goals.md` | Prompt template for Agent 0 (Goals) |
| `n8n/prompts/agent-1a-metrics-analysis.md` | Prompt template for Agent 1A (Metrics) |
| `n8n/prompts/agent-1b-external-context.md` | Prompt template for Agent 1B (External context) |
| `n8n/prompts/agent-1c-editorial-calendar.md` | Prompt template for Agent 1C (Calendar) |
| `n8n/prompts/agent-2-strategist.md` | Prompt template for Agent 2 (Strategy) |
| `n8n/prompts/agent-2r-strategic-reviewer.md` | Prompt template for Agent 2R (Review) |
| `n8n/prompts/agent-3-copy-writer.md` | Prompt template for Agent 3 (Copy) |
| `n8n/prompts/agent-4a-image-prompter.md` | Prompt template for Agent 4A (Image prompts) |
| `n8n/prompts/agent-4b-quality-reviewer.md` | Prompt template for Agent 4B (Quality review) |
| `n8n/workflows/workflow-5-monthly-goals.json` | n8n workflow template for import reference |
| `n8n/workflows/workflow-6-biweekly-pipeline.json` | n8n workflow template for import reference |
| `n8n/workflows/workflow-7-regeneration.json` | n8n workflow template for import reference |
| `src/app/actions/regeneration.ts` | Server action to call Workflow 7 webhook |
| `n8n/GUIA-WORKFLOW-5.md` | Step-by-step guide for creating Workflow 5 in n8n UI |
| `n8n/GUIA-WORKFLOW-6.md` | Step-by-step guide for creating Workflow 6 in n8n UI |
| `n8n/GUIA-WORKFLOW-7.md` | Step-by-step guide for creating Workflow 7 in n8n UI |

---

## Task 1: Database Migration 003

**Files:**
- Create: `supabase/migrations/003_mcis_pipeline_additions.sql`

- [ ] **Step 1: Create the migration file**

```sql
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
```

- [ ] **Step 1b: Update ContentCycleRow type**

In `src/types/database.ts`, add `updated_at: string` to the `ContentCycleRow` interface (after `created_at`).

- [ ] **Step 2: Apply migration via Supabase MCP**

Execute each SQL statement via the Supabase MCP `execute_sql` tool. Run them one at a time to catch errors.

- [ ] **Step 3: Verify**

```sql
-- Check updated_at column exists
SELECT column_name FROM information_schema.columns WHERE table_name = 'content_cycles' AND column_name = 'updated_at';

-- Check constraints
SELECT constraint_name FROM information_schema.table_constraints WHERE table_name = 'generated_ideas' AND constraint_type = 'CHECK';

-- Check bucket
SELECT id, name, public FROM storage.buckets WHERE id = 'content-images';
```

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/003_mcis_pipeline_additions.sql
git commit -m "feat: add migration 003 — content_cycles updated_at, iteration limits, storage bucket"
```

---

## Task 2: Agent Prompt Templates

**Files:**
- Create: `n8n/prompts/agent-0-monthly-goals.md`
- Create: `n8n/prompts/agent-1a-metrics-analysis.md`
- Create: `n8n/prompts/agent-1b-external-context.md`
- Create: `n8n/prompts/agent-1c-editorial-calendar.md`
- Create: `n8n/prompts/agent-2-strategist.md`
- Create: `n8n/prompts/agent-2r-strategic-reviewer.md`
- Create: `n8n/prompts/agent-3-copy-writer.md`
- Create: `n8n/prompts/agent-4a-image-prompter.md`
- Create: `n8n/prompts/agent-4b-quality-reviewer.md`

Each prompt template is a markdown file with the system prompt for that agent. The prompt is copied into the n8n Code node as a string that gets sent to the Claude API.

Prompts must include:
- Role definition
- Brand context reference (paleta, tom de voz, pilares)
- Input format (what data the agent receives)
- Output format (exact JSON schema expected)
- Constraints (what NOT to do)
- Examples where helpful

- [ ] **Step 1: Create Agent 0 — Monthly Goals prompt**

Reference: `modify_brand_context.md` sections 1, 4, 5

- [ ] **Step 2: Create Agent 1A — Metrics Analysis prompt**

Reference: `meta_campaign_snapshots` table schema

- [ ] **Step 3: Create Agent 1B — External Context prompt**

Reference: `modify_brand_context.md` section 5 (Sazonalidade)

- [ ] **Step 4: Create Agent 1C — Editorial Calendar prompt**

Input: outputs from 1A + 1B + monthly_goals

- [ ] **Step 5: Create Agent 2 — Strategist prompt**

Input: calendar from 1C + monthly_goals + brand context

- [ ] **Step 6: Create Agent 2R — Strategic Reviewer prompt**

Input: strategy from Agent 2 + monthly_goals. Output: approved boolean + reasons

- [ ] **Step 7: Create Agent 3 — Copy Writer prompt**

Input: strategy for one day + brand context. Output: 3 ranked ideas with full copy

- [ ] **Step 8: Create Agent 4A — Image Prompter prompt**

Input: copy from Agent 3 + brand visual guidelines. Output: 3 distinct image prompts for Flux.1

- [ ] **Step 9: Create Agent 4B — Quality Reviewer prompt**

Input: all ideas + images + brand guidelines. Output: quality_review JSON with confidence score

- [ ] **Step 10: Commit all prompts**

```bash
git add n8n/prompts/
git commit -m "feat: add prompt templates for 9 MCIS agents"
```

---

## Task 3: Workflow [5] — Monthly Goals (n8n)

**Files:**
- Create: `n8n/GUIA-WORKFLOW-5.md`
- Create: `n8n/workflows/workflow-5-monthly-goals.json`

This workflow has 6 nodes:

```
[Schedule Trigger] → [Config] → [Fetch Historical Data] → [Claude: Propose Goals] → [Save to monthly_goals] → [Send Email Notification]
```

- [ ] **Step 1: Write the step-by-step guide for creating Workflow 5 in n8n UI**

Guide should cover each node with exact configuration, similar to `n8n/GUIA-PASSO-A-PASSO.md` format.

Nodes:
1. **Schedule Trigger** — 1° dia útil do mês, 7h, timezone São Paulo
2. **Config** (Code) — API keys (Anthropic, Supabase, Resend), brand context string
3. **Fetch Historical Data** (HTTP Request) — GET `meta_campaign_snapshots` (últimos 60 dias) + GET `monthly_goals` (último mês)
4. **Claude: Propose Goals** (HTTP Request) — POST to `api.anthropic.com/v1/messages` with Agent 0 prompt + historical data as context. Response format: JSON with goals fields
5. **Save to monthly_goals** (HTTP Request) — POST to Supabase REST `monthly_goals` with `Prefer: resolution=merge-duplicates` and `on_conflict=month`
6. **Send Email** (HTTP Request) — POST to Resend API notifying operator that goals are ready for review

- [ ] **Step 2: Create JSON template for import reference**

- [ ] **Step 3: Test workflow manually in n8n**

Execute via n8n "Test Workflow". Verify:
- Goals saved in `monthly_goals` table
- Email received
- JSON output matches expected schema

- [ ] **Step 4: Commit**

```bash
git add n8n/GUIA-WORKFLOW-5.md n8n/workflows/workflow-5-monthly-goals.json
git commit -m "feat: add Workflow 5 — Monthly Goals agent"
```

---

## Task 4: Workflow [6] — Biweekly Pipeline, BLOCO 1-2 (n8n)

**Files:**
- Create: `n8n/GUIA-WORKFLOW-6.md` (start)

Start building Workflow 6 incrementally. This task covers the first 3 blocks (research + calendar).

Nodes for this task:

```
[Schedule Trigger] → [Config] → [Create Cycle in DB]
    → [Fetch Metrics 60d] → [Claude: Agent 1A] → [Save 1A output]
    → [Claude: Agent 1B] → [Save 1B output]
    → [Claude: Agent 1C] → [Save Calendar output]
```

- [ ] **Step 1: Create workflow in n8n, add Trigger + Config + Goals Guard + Create Cycle**

- Schedule Trigger: segundas, semanas 1 e 3, 6h, timezone São Paulo
- Config: all API keys + brand context
- **Goals Guard** (HTTP Request + IF): GET `monthly_goals` where `month = current_month`. IF result is empty → send alert email to admin ("Nenhuma meta definida para o mês") and STOP. IF exists → continue.
- Create Cycle: POST to `content_cycles` with `cycle_start`, `cycle_end`, `goal_id`, `status: 'running'`

- [ ] **Step 2: Add Fetch Metrics + Agent 1A nodes**

- Fetch: GET `meta_campaign_snapshots` last 60 days
- Claude HTTP Request: POST to Anthropic API with Agent 1A prompt + metrics data
- Parse response + save to `content_cycles.agent_outputs` (JSONB merge)

- [ ] **Step 3: Add Agent 1B nodes**

- Claude HTTP Request: POST to Anthropic API with Agent 1B prompt + current date context
- Save to `content_cycles.agent_outputs`

- [ ] **Step 4: Add Agent 1C nodes**

- Claude HTTP Request: POST with Agent 1C prompt + outputs from 1A/1B + monthly goals
- Parse calendar array
- Save to `content_cycles.agent_outputs`

- [ ] **Step 5: Test BLOCO 1-2 manually**

Execute workflow. Verify in Supabase:
- New row in `content_cycles` with status `running`
- `agent_outputs` JSONB contains keys for `agent_1a`, `agent_1b`, `agent_1c`
- Calendar array has ~7-8 slots with dates, pillars, formats

- [ ] **Step 6: Update guide + commit**

```bash
git add n8n/GUIA-WORKFLOW-6.md
git commit -m "feat: add Workflow 6 BLOCO 1-2 — research + calendar agents"
```

---

## Task 5: Workflow [6] — BLOCO 3 Strategy + Review (n8n)

Continue building Workflow 6 with the strategy and review agents.

```
→ [Claude: Agent 2] → [Claude: Agent 2R] → [IF: approved?]
    → TRUE: continue to BLOCO 4
    → FALSE: [Loop back to Agent 2 with feedback, max 2x]
```

- [ ] **Step 1: Add Agent 2 (Strategist) nodes**

- Claude HTTP Request with Agent 2 prompt + calendar from 1C + goals + brand context
- Save strategy to `agent_outputs`

- [ ] **Step 2: Add Agent 2R (Reviewer) nodes**

- Claude HTTP Request with Agent 2R prompt + strategy from Agent 2 + goals
- Parse response: `{ approved: boolean, reasons: string[] }`

- [ ] **Step 3: Add IF node + loop logic**

- IF `approved === true` → continue to BLOCO 4
- IF `approved === false` → loop back to Agent 2 with rejection reasons
- Use n8n loop with counter (max 2 iterations)
- If still rejected after 2 iterations, continue anyway with latest version

- [ ] **Step 4: Test BLOCO 3 manually**

Verify `agent_outputs` contains `agent_2` and `agent_2r` keys with strategy + review

- [ ] **Step 5: Commit**

```bash
git add n8n/GUIA-WORKFLOW-6.md
git commit -m "feat: add Workflow 6 BLOCO 3 — strategy + review agents with loop"
```

---

## Task 6: Workflow [6] — BLOCO 4 Copy Writer (n8n)

```
→ [Loop: for each day in calendar]
    → [Claude: Agent 3] → [Save 3 ideas to generated_ideas]
```

- [ ] **Step 1: Add loop node for calendar days**

- Code node: extract calendar array from `agent_outputs.agent_1c`
- Split into individual items (one per day)

- [ ] **Step 2: Add Agent 3 (Copy Writer) node**

- Claude HTTP Request with Agent 3 prompt + strategy for that day + brand context
- Response: 3 ranked ideas with title, copy, hashtags, CTA, slide_structure

- [ ] **Step 3: Add Save Ideas node**

- Code node: transform 3 ideas into Supabase insert format
- HTTP Request: POST to `generated_ideas` (batch insert)
- Each idea gets `cycle_id`, `scheduled_date`, `recommendation_rank` (1, 2, 3)

- [ ] **Step 4: Test BLOCO 4 manually**

Verify in Supabase:
- `generated_ideas` has ~24 rows (8 days x 3 ranks)
- Each idea has title, copy, hashtags, CTA
- `approval_status` = 'pending' for all

- [ ] **Step 5: Commit**

```bash
git add n8n/GUIA-WORKFLOW-6.md
git commit -m "feat: add Workflow 6 BLOCO 4 — copy writer agent with day loop"
```

---

## Task 7: Workflow [6] — BLOCO 5 Image Generation (n8n)

```
→ [Loop: for each rank-1 idea]
    → [Claude: Agent 4A — generate 3 prompts] → [fal.ai x3] → [Upload to Supabase Storage] → [Save to image_variations]
```

- [ ] **Step 1: Add loop node for rank-1 ideas**

- HTTP Request: GET `generated_ideas` where `cycle_id` = current and `recommendation_rank` = 1
- Split into items

- [ ] **Step 2: Add Agent 4A (Image Prompter) node**

- Claude HTTP Request with Agent 4A prompt + idea copy + brand visual guidelines
- Response: 3 distinct image prompts (editorial, collage, conceitual)

- [ ] **Step 3: Add fal.ai image generation nodes**

- Code node: split 3 prompts into items
- HTTP Request to fal.ai: `POST https://queue.fal.run/fal-ai/flux-pro/v1.1`
  - Header: `Authorization: Key {{ $('Config').item.json.falAiKey }}`
  - Body: `{ "prompt": "...", "image_size": { "width": 1080, "height": 1080 } }`
  - Settings: Retry 3x, Wait 30s, Timeout 60s
- Wait for result (fal.ai returns URL)

- [ ] **Step 4: Add Supabase Storage upload nodes**

- HTTP Request: download image from fal.ai temp URL
- HTTP Request: upload to `https://pzvfwhuwekpvfergvumq.supabase.co/storage/v1/object/content-images/{filename}`
- Save permanent URL

- [ ] **Step 5: Add Save to image_variations node**

- HTTP Request: POST to `image_variations` with `idea_id`, `variation_number`, `image_url`, `prompt_used`

- [ ] **Step 6: Test BLOCO 5 manually**

Verify:
- Images visible in Supabase Storage bucket `content-images`
- `image_variations` has 3 rows per rank-1 idea
- URLs are permanent (not fal.ai temp URLs)

- [ ] **Step 7: Commit**

```bash
git add n8n/GUIA-WORKFLOW-6.md
git commit -m "feat: add Workflow 6 BLOCO 5 — image generation with fal.ai + storage"
```

---

## Task 8: Workflow [6] — BLOCO 6 Quality Review + Finalize (n8n)

```
→ [Claude: Agent 4B] → [Update quality_review on each idea]
→ [Update Cycle status → awaiting_approval]
→ [Send Email: content ready for review]
```

- [ ] **Step 1: Add Agent 4B (Quality Reviewer) node**

- Fetch all rank-1 ideas for this cycle with their images
- Claude HTTP Request with Agent 4B prompt + all ideas + brand guidelines
- Response: array of `{ idea_id, confidence_score, issues[], approved: boolean }`

- [ ] **Step 2: Add Save Quality Review nodes**

- Loop through results
- HTTP Request: PATCH each `generated_idea` with `quality_review` JSONB

- [ ] **Step 3: Add Finalize nodes**

- HTTP Request: PATCH `content_cycles` with `status: 'awaiting_approval'`
- HTTP Request: POST to Resend — email to all users with link to `/dashboard/content`

- [ ] **Step 4: Test complete Workflow 6 end-to-end**

Run full workflow. Verify:
- `content_cycles` status = `awaiting_approval`
- All rank-1 ideas have `quality_review` with `confidence_score`
- Email received with link to dashboard
- Dashboard `/dashboard/content` shows the generated content

- [ ] **Step 5: Commit**

```bash
git add n8n/GUIA-WORKFLOW-6.md
git commit -m "feat: add Workflow 6 BLOCO 6 — quality review + notification"
```

---

## Task 9: Server Action for Regeneration Webhook

**Files:**
- Create: `src/app/actions/regeneration.ts`

- [ ] **Step 1: Create regeneration server action**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const N8N_WEBHOOK_URL = process.env.N8N_REGENERATION_WEBHOOK_URL ?? ''
const N8N_WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET ?? ''

export async function triggerRegeneration(data: {
  action: 'regenerate_copy' | 'regenerate_image' | 'generate_images'
  entityId: string
  feedbackType: string[]
  feedbackNotes: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Check iteration limit
  if (data.action === 'regenerate_copy') {
    const { data: idea } = await supabase
      .from('generated_ideas')
      .select('iteration_count')
      .eq('id', data.entityId)
      .single()
    if (idea && (idea as { iteration_count: number }).iteration_count >= 3) {
      throw new Error('Maximum regeneration limit reached (3)')
    }
  }

  if (data.action === 'regenerate_image') {
    const { data: image } = await supabase
      .from('image_variations')
      .select('iteration_count')
      .eq('id', data.entityId)
      .single()
    if (image && (image as { iteration_count: number }).iteration_count >= 3) {
      throw new Error('Maximum regeneration limit reached (3)')
    }
  }

  // Save feedback
  await supabase.from('agent_feedback').insert({
    entity_type: data.action === 'regenerate_image' ? 'image' : 'idea',
    entity_id: data.entityId,
    feedback_type: data.feedbackType,
    feedback_notes: data.feedbackNotes || null,
    reviewed_by: user.id,
  })

  // Call n8n webhook
  if (!N8N_WEBHOOK_URL) throw new Error('Regeneration webhook URL not configured')

  const response = await fetch(N8N_WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-webhook-secret': N8N_WEBHOOK_SECRET,
    },
    body: JSON.stringify({
      action: data.action,
      entity_id: data.entityId,
      feedback_type: data.feedbackType,
      feedback_notes: data.feedbackNotes,
    }),
  })

  if (!response.ok) throw new Error(`Regeneration webhook failed: ${response.status}`)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `triggered ${data.action}`,
    entity_type: data.action === 'regenerate_image' ? 'image_variations' : 'generated_ideas',
    entity_id: data.entityId,
  })

  revalidatePath('/dashboard/content')
}
```

- [ ] **Step 2: Add env variable to `.env.example`**

Add `N8N_REGENERATION_WEBHOOK_URL=` to `.env.example`

- [ ] **Step 3: Verify build passes**

```bash
npm run build
```

- [ ] **Step 4: Commit**

```bash
git add src/app/actions/regeneration.ts .env.example
git commit -m "feat: add regeneration server action with webhook trigger"
```

---

## Task 10: Workflow [7] — Regeneration Webhook (n8n)

**Files:**
- Create: `n8n/GUIA-WORKFLOW-7.md`
- Create: `n8n/workflows/workflow-7-regeneration.json`

```
[Webhook] → [Config] → [IF: action?]
    → regenerate_copy: [Fetch idea + feedback history] → [Claude: Agent 3] → [Update idea]
    → regenerate_image: [Fetch image + idea + feedback] → [Claude: 4A] → [fal.ai x3] → [Upload] → [Update images]
    → generate_images: [Fetch idea] → [Claude: 4A] → [fal.ai x3] → [Upload] → [Insert images]
```

- [ ] **Step 1: Write guide for Workflow 7**

- Webhook trigger: POST `/content-regenerate`
- Config: API keys
- IF node: route based on `action` field
- Each branch reuses the same Claude/fal.ai pattern from Workflow 6

- [ ] **Step 2: Create JSON template**

- [ ] **Step 3: Create workflow in n8n UI following guide**

- [ ] **Step 4: Copy Production webhook URL and set as `N8N_REGENERATION_WEBHOOK_URL` in Vercel env vars**

- [ ] **Step 5: Test each action manually**

Send test payloads via curl:
```bash
curl -X POST https://modify.app.n8n.cloud/webhook/content-regenerate \
  -H "Content-Type: application/json" \
  -d '{"action":"regenerate_copy","entity_id":"IDEA_UUID","feedback_type":["tom inadequado"],"feedback_notes":"Mais descontraído"}'
```

- [ ] **Step 6: Commit**

```bash
git add n8n/GUIA-WORKFLOW-7.md n8n/workflows/workflow-7-regeneration.json
git commit -m "feat: add Workflow 7 — regeneration webhook"
```

---

## Task 11: Integration Test — Full Pipeline

- [ ] **Step 1: Run Workflow 5 (Monthly Goals)**

Execute manually in n8n. Verify goals appear in `/dashboard/goals`.

- [ ] **Step 2: Approve goals in dashboard**

Open `/dashboard/goals`, review and save.

- [ ] **Step 3: Run Workflow 6 (Biweekly Pipeline)**

Execute manually. Monitor execution in n8n — all nodes should complete green.

- [ ] **Step 4: Verify generated content**

Check Supabase:
```sql
SELECT COUNT(*) FROM generated_ideas WHERE cycle_id = 'LATEST_CYCLE_ID';
-- Expected: ~24 (8 days x 3 ranks)

SELECT COUNT(*) FROM image_variations iv
JOIN generated_ideas gi ON iv.idea_id = gi.id
WHERE gi.cycle_id = 'LATEST_CYCLE_ID';
-- Expected: ~24 (8 rank-1 ideas x 3 variations)
```

- [ ] **Step 5: Review content in dashboard**

Open `/dashboard/content`. Verify:
- Ideas grouped by day
- Rank 1 in focus, ranks 2-3 in "Alternativas"
- 3 image variations per rank-1 idea
- Quality review scores visible

- [ ] **Step 6: Test approval flow**

- Approve one idea
- Promote to post
- Verify post appears in `/dashboard/calendar`

- [ ] **Step 7: Test regeneration flow**

- Reject one idea with feedback
- Verify Workflow 7 executes
- Verify updated idea appears in dashboard

- [ ] **Step 8: Publish workflows on schedule**

Once all tests pass:
- Workflow 5: Publish with schedule (1° dia útil, 7h)
- Workflow 6: Publish with schedule (seg semanas 1+3, 6h)
- Workflow 7: Publish (always active for webhook)

- [ ] **Step 9: Commit final state**

```bash
git add n8n/ src/app/actions/regeneration.ts supabase/migrations/003_mcis_pipeline_additions.sql src/types/database.ts .env.example
git commit -m "feat: complete MCIS agent pipeline — all workflows tested and active"
```
