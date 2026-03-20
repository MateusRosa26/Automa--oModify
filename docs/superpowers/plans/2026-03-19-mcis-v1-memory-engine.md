bom # MCIS v1 Memory Engine — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add structured memory (performance tracking, edit diffs, references bank) + TikTok channel to the MCIS content pipeline.

**Architecture:** 3 memory inputs (performance, edits, references) feed a Style Profile that is injected into all agents. Multi-channel adds TikTok copy generation alongside Instagram in the same pipeline. All built on existing Supabase + n8n + Next.js stack.

**Tech Stack:** Supabase (PostgreSQL + Storage), n8n Cloud (workflows), Next.js 16 (dashboard), Claude Sonnet 4 (agents), Claude Haiku 4.5 (edit classification), Flux.1 Pro via fal.ai (images), Instagram Graph API (metrics)

**Spec:** `docs/superpowers/specs/2026-03-19-mcis-v1-memory-engine-design.md`

---

## File Map

| File | Responsibility |
|---|---|
| `supabase/migrations/007_mcis_v1_memory_engine.sql` | DB migration: new tables + columns |
| `src/types/database.ts` | Add new row types + update existing |
| `src/app/actions/inspiration-references.ts` | CRUD for references bank |
| `src/app/actions/edit-diffs.ts` | Calculate + classify edit diffs |
| `src/app/actions/generated-ideas.ts` | Modify promote to capture diffs |
| `src/app/actions/posts.ts` | Add instagram link save |
| `src/app/dashboard/references/page.tsx` | References bank page |
| `src/components/references/ReferencesClient.tsx` | References list + CRUD |
| `src/components/references/ReferenceCard.tsx` | Single reference card |
| `src/components/references/CreateReferenceModal.tsx` | Create/edit modal |
| `src/components/content/InstagramLinkInput.tsx` | Post link input after approval |
| `src/components/content/ChannelTabs.tsx` | Instagram/TikTok tab selector |
| `src/components/content/GeneratedIdeaCard.tsx` | Add instagram link + channel badge |
| `src/components/content/ContentReviewClient.tsx` | Add channel filter |
| `src/components/layout/Sidebar.tsx` | Add references nav item |
| `n8n/nodes-v2/02-agent-context-builder.js` | Rewrite Load Feedback → full context builder |
| `n8n/nodes-v2/12-prep-copy-multichannel.js` | Agent 3 with Instagram + TikTok |
| `n8n/nodes-v2/13-parse-copy-multichannel.js` | Parse 6 ideas per day (3 per channel) |
| `n8n/nodes-v2/14-FINAL-prep-image-prompts-v2.js` | Image prompts with full context + references |
| `n8n/nodes-v2/w8-performance-collector.js` | Workflow 8 nodes |
| `n8n/workflows/workflow-8-performance-collector.json` | Workflow 8 JSON |

---

## Task 1: Database Migration 007

**Files:**
- Create: `supabase/migrations/007_mcis_v1_memory_engine.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- 007_mcis_v1_memory_engine.sql

-- 1. Posts: Instagram ID for metric fetching
ALTER TABLE public.posts ADD COLUMN instagram_post_id text;
CREATE INDEX idx_posts_instagram_post_id ON public.posts (instagram_post_id) WHERE instagram_post_id IS NOT NULL;

-- 2. Generated Ideas: snapshot for edit tracking + channel
ALTER TABLE public.generated_ideas ADD COLUMN original_snapshot jsonb;
ALTER TABLE public.generated_ideas ADD COLUMN channel text NOT NULL DEFAULT 'instagram';

-- 3. Edit Diffs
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

-- 4. Post Performance: add finalization flag
ALTER TABLE public.post_performance ADD COLUMN metrics_finalized boolean DEFAULT false;

-- 5. Inspiration References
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

- [ ] **Step 2: Apply migration via Supabase Management API**

Execute each statement via the Supabase API. Run one at a time.

- [ ] **Step 3: Verify**

```sql
SELECT column_name FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'instagram_post_id';
SELECT column_name FROM information_schema.columns WHERE table_name = 'generated_ideas' AND column_name IN ('original_snapshot', 'channel');
SELECT table_name FROM information_schema.tables WHERE table_name IN ('edit_diffs', 'inspiration_references');
```

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/007_mcis_v1_memory_engine.sql
git commit -m "feat: add migration 007 — edit_diffs, inspiration_references, channel, snapshot"
```

---

## Task 2: Update TypeScript Types

**Files:**
- Modify: `src/types/database.ts`

- [ ] **Step 1: Add new types and update existing**

Add after `AgentFeedbackRow`:

```typescript
export interface EditDiffRow {
  id: string
  idea_id: string
  cycle_id: string | null
  field: string
  original_value: string | null
  edited_value: string | null
  diff_category: string
  diff_detail: string | null
  created_at: string
}

export interface InspirationReferenceRow {
  id: string
  type: 'visual' | 'copy' | 'concept'
  url: string | null
  description: string
  tags: string[]
  pillar: string | null
  active: boolean
  created_by: string | null
  created_at: string
}
```

Update `ContentFormat` type:
```typescript
export type ContentFormat = 'carousel' | 'collage' | 'single_image' | 'reel'
```

Update `GeneratedIdeaRow` — add after `updated_at`:
```typescript
  original_snapshot: Record<string, unknown> | null
  channel: string
```

Update `PostRow` — add after `creative_url`:
```typescript
  instagram_post_id: string | null
```

Update the `Database` interface `Tables` section:
- Add `edit_diffs` and `inspiration_references` table entries
- In `generated_ideas.Insert`, add `original_snapshot` and `channel` to the `Omit` list (they have DB defaults)
- In `posts.Insert`, add `instagram_post_id` as optional

- [ ] **Step 2: Verify build**

```bash
npm run build
```

- [ ] **Step 3: Commit**

```bash
git add src/types/database.ts
git commit -m "feat: add EditDiffRow, InspirationReferenceRow types, update GeneratedIdeaRow + PostRow"
```

---

## Task 3: References Bank — Server Actions

**Files:**
- Create: `src/app/actions/inspiration-references.ts`

- [ ] **Step 1: Create CRUD actions**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { InspirationReferenceRow } from '@/types/database'

export async function getReferences(filters?: { type?: string; active?: boolean }) {
  const supabase = await createClient()
  let query = supabase.from('inspiration_references').select('*').order('created_at', { ascending: false })
  if (filters?.type) query = query.eq('type', filters.type)
  if (filters?.active !== undefined) query = query.eq('active', filters.active)
  const { data } = await query
  return (data as InspirationReferenceRow[]) ?? []
}

export async function createReference(data: {
  type: 'visual' | 'copy' | 'concept'
  url?: string
  description: string
  tags: string[]
  pillar?: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const { error } = await supabase.from('inspiration_references').insert({
    ...data,
    created_by: user.id,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/references')
}

export async function toggleReference(id: string, active: boolean) {
  const supabase = await createClient()
  await supabase.from('inspiration_references').update({ active }).eq('id', id)
  revalidatePath('/dashboard/references')
}

export async function updateReference(id: string, data: {
  description?: string
  url?: string
  tags?: string[]
  pillar?: string
}) {
  const supabase = await createClient()
  await supabase.from('inspiration_references').update(data).eq('id', id)
  revalidatePath('/dashboard/references')
}

export async function deleteReference(id: string) {
  const supabase = await createClient()
  await supabase.from('inspiration_references').delete().eq('id', id)
  revalidatePath('/dashboard/references')
}
```

- [ ] **Step 2: Build check**
- [ ] **Step 3: Commit**

```bash
git add src/app/actions/inspiration-references.ts
git commit -m "feat: add CRUD server actions for inspiration references"
```

---

## Task 4: References Bank — Dashboard Page

**Files:**
- Create: `src/app/dashboard/references/page.tsx`
- Create: `src/components/references/ReferencesClient.tsx`
- Create: `src/components/references/CreateReferenceModal.tsx`
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Create the page (server component)**

```typescript
// src/app/dashboard/references/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ReferencesClient } from '@/components/references/ReferencesClient'
import type { UserRow, InspirationReferenceRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function ReferencesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: refsData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('inspiration_references').select('*').order('created_at', { ascending: false }),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  return <ReferencesClient references={(refsData as InspirationReferenceRow[]) ?? []} canEdit={canEdit} />
}
```

- [ ] **Step 2: Create ReferencesClient component**

Client component with:
- Filter tabs by type (all / visual / copy / concept)
- Grid of reference cards with description, tags, type badge, active toggle
- "+ Adicionar referência" button → opens CreateReferenceModal
- Each card has toggle active/inactive + delete button

- [ ] **Step 3: Create CreateReferenceModal**

Modal with:
- Type selector (visual / copy / concept)
- URL field (optional)
- Description textarea
- Tags multi-select (visual, editorial, collage, hook, carousel, organic, etc.)
- Pillar selector (optional, dropdown of 6 pillars)

- [ ] **Step 4: Add to Sidebar**

In `src/components/layout/Sidebar.tsx`, add after the brand nav item:
```typescript
import { Bookmark } from 'lucide-react'
// In navItems array:
{ href: '/dashboard/references', label: 'Referências', icon: Bookmark },
```

- [ ] **Step 5: Build + commit**

```bash
git add src/app/dashboard/references/ src/components/references/ src/components/layout/Sidebar.tsx
git commit -m "feat: add references bank page with CRUD"
```

---

## Task 5: Edit Diffs — Capture + Classify

**Files:**
- Create: `src/app/actions/edit-diffs.ts`
- Modify: `src/app/actions/generated-ideas.ts`

- [ ] **Step 1: Create edit-diffs action**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'

const HAIKU_MODEL = 'claude-haiku-4-5-20251001'
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY ?? ''

const DIFF_CATEGORIES = [
  'tone_shift', 'length_change', 'hook_change',
  'cta_change', 'hashtag_change', 'structure_change', 'minor_edit'
] as const

export async function calculateAndSaveDiffs(ideaId: string) {
  const supabase = await createClient()

  const { data: idea } = await supabase
    .from('generated_ideas')
    .select('id, cycle_id, title, copy, hashtags, cta, original_snapshot')
    .eq('id', ideaId)
    .single()

  if (!idea?.original_snapshot) return

  const snapshot = idea.original_snapshot as Record<string, unknown>
  const fields = ['title', 'copy', 'hashtags', 'cta'] as const
  const diffs: Array<{ field: string; original: string; edited: string }> = []

  for (const field of fields) {
    const original = JSON.stringify(snapshot[field] ?? '')
    const edited = JSON.stringify(idea[field] ?? '')
    if (original !== edited) {
      diffs.push({ field, original: String(snapshot[field] ?? ''), edited: String(idea[field] ?? '') })
    }
  }

  if (diffs.length === 0) return

  // Classify each diff via Haiku
  for (const diff of diffs) {
    const classification = await classifyDiff(diff.field, diff.original, diff.edited)
    await supabase.from('edit_diffs').insert({
      idea_id: ideaId,
      cycle_id: idea.cycle_id,
      field: diff.field,
      original_value: diff.original,
      edited_value: diff.edited,
      diff_category: classification.category,
      diff_detail: classification.detail,
    })
  }
}

async function classifyDiff(field: string, original: string, edited: string) {
  if (!ANTHROPIC_KEY) return { category: 'minor_edit', detail: 'No API key' }

  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: HAIKU_MODEL,
        max_tokens: 200,
        system: 'Classify this content edit. Return ONLY JSON: {"category":"tone_shift|length_change|hook_change|cta_change|hashtag_change|structure_change|minor_edit","detail":"brief description in Portuguese"}',
        messages: [{
          role: 'user',
          content: `Field: ${field}\nOriginal: ${original.substring(0, 500)}\nEdited: ${edited.substring(0, 500)}\n\nClassify this edit.`
        }]
      })
    })
    const data = await resp.json()
    const text = data.content?.[0]?.text ?? '{}'
    const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return { category: 'minor_edit', detail: 'classification failed' }
  }
}
```

- [ ] **Step 2: Modify promoteGeneratedIdeaToPost to save diffs**

In `src/app/actions/generated-ideas.ts`, import and call `calculateAndSaveDiffs` inside `promoteGeneratedIdeaToPost`, after the approval update:

```typescript
import { calculateAndSaveDiffs } from '@/app/actions/edit-diffs'

// Inside promoteGeneratedIdeaToPost, after updating approval_status:
await calculateAndSaveDiffs(ideaId)
```

- [ ] **Step 3: Note — original_snapshot population**

The `original_snapshot` field is populated in the Parse Copy Multichannel node (Task 9, Step 2). This ensures every idea saved has its original state captured for diff tracking.

- [ ] **Step 4: Add ANTHROPIC_API_KEY to .env.example**

```
ANTHROPIC_API_KEY=your_anthropic_api_key
```

- [ ] **Step 5: Build + commit**

```bash
git add src/app/actions/edit-diffs.ts src/app/actions/generated-ideas.ts .env.example
git commit -m "feat: add edit diff capture + Haiku classification on promote"
```

---

## Task 6: Instagram Link Input

**Files:**
- Create: `src/components/content/InstagramLinkInput.tsx`
- Modify: `src/app/actions/posts.ts`
- Modify: `src/components/content/GeneratedIdeaCard.tsx`

- [ ] **Step 1: Create server action to save instagram link**

Add to `src/app/actions/posts.ts`:

```typescript
export async function saveInstagramLink(postId: string, instagramUrl: string) {
  const supabase = await createClient()
  // Extract shortcode from URL: instagram.com/p/ABC123/ or instagram.com/reel/ABC123/
  const match = instagramUrl.match(/\/(p|reel)\/([A-Za-z0-9_-]+)/)
  const shortcode = match?.[2] ?? instagramUrl
  await supabase.from('posts').update({ instagram_post_id: shortcode }).eq('id', postId)
  revalidatePath('/dashboard/content')
}
```

- [ ] **Step 2: Create InstagramLinkInput component**

Small inline component:
- Text input with placeholder "https://instagram.com/p/..."
- Save button
- Shows saved shortcode if exists

- [ ] **Step 3: Add to GeneratedIdeaCard**

After the "Promovido para calendário" badge, show the InstagramLinkInput when `idea.promoted_post_id` exists.

- [ ] **Step 4: Build + commit**

```bash
git add src/components/content/InstagramLinkInput.tsx src/app/actions/posts.ts src/components/content/GeneratedIdeaCard.tsx
git commit -m "feat: add Instagram link input on promoted ideas"
```

---

## Task 7: Channel Support (Instagram + TikTok)

**Files:**
- Modify: `src/components/content/ContentReviewClient.tsx`
- Create: `src/components/content/ChannelTabs.tsx`
- Modify: `src/components/content/GeneratedIdeaCard.tsx`
- Modify: `src/components/content/ContentDayGroup.tsx`

- [ ] **Step 1: Create ChannelTabs component**

```typescript
// Simple tab bar: Instagram | TikTok | Todos
```

- [ ] **Step 2: Add channel filter to ContentReviewClient**

Add state `channelFilter` and filter ideas by `idea.channel`. Pass to ChannelTabs.

- [ ] **Step 3: Add channel badge to GeneratedIdeaCard**

Show "Instagram" or "TikTok" badge next to format badge.

- [ ] **Step 4: Update ContentDayGroup**

Group by date → channel → rank. Show Instagram ideas first, TikTok below.

- [ ] **Step 5: Build + commit**

```bash
git add src/components/content/
git commit -m "feat: add channel tabs + filter for Instagram/TikTok"
```

---

## Task 8: Agent Context Builder (n8n)

**Files:**
- Create: `n8n/nodes-v2/02-agent-context-builder.js`

- [ ] **Step 1: Write the Agent Context Builder node**

Replaces `02-load-feedback-v2.js`. Builds complete context:

1. Fetch brand_context from DB
2. Fetch post_performance (top 20 by engagement)
3. Fetch edit_diffs (last 50) → aggregate patterns
4. Fetch inspiration_references (active, max 5 per type)
5. Fetch agent_feedback (last 20)
6. Fetch generated_ideas approval patterns (last 30)
7. Build Style Profile JSON
8. Return unified context

Key: Style Profile is computed in JS (aggregations, counts, templates), no LLM call.

- [ ] **Step 2: Commit**

```bash
git add n8n/nodes-v2/02-agent-context-builder.js
git commit -m "feat: add Agent Context Builder with Style Profile"
```

---

## Task 9: Multi-channel Copy Agent (n8n)

**Files:**
- Create: `n8n/nodes-v2/12-prep-copy-multichannel.js`
- Create: `n8n/nodes-v2/13-parse-copy-multichannel.js`

- [ ] **Step 1: Write Prepare Copy Multichannel**

Same as current `12-prep-copy.js` but system prompt asks for 3 Instagram + 3 TikTok variations per day. TikTok format: script with timestamps, strong 3s hook, trending language.

- [ ] **Step 2: Write Parse Copy Multichannel**

Parse 6 ideas per day (3 Instagram + 3 TikTok), add `channel` field to each. Populate `original_snapshot` for every idea:

```javascript
// Inside the parse loop, for each idea:
original_snapshot: {
  title: idea.title,
  copy: idea.copy,
  hashtags: idea.hashtags,
  cta: idea.cta,
  slide_structure: idea.slide_structure
}
```

- [ ] **Step 3: Commit**

```bash
git add n8n/nodes-v2/12-prep-copy-multichannel.js n8n/nodes-v2/13-parse-copy-multichannel.js
git commit -m "feat: add multi-channel copy agent (Instagram + TikTok)"
```

---

## Task 10: Improved Image Prompts (n8n)

**Files:**
- Create: `n8n/nodes-v2/14-prep-image-prompts-v2.js`

- [ ] **Step 1: Write improved image prompt node**

Changes from current:
1. Receives full copy + slide_structure (not just title + 200 chars)
2. Receives visual references from Agent Context Builder
3. Palette as guide: "use brand palette as base, but prioritize the image telling the same story as the copy. Natural color variations are welcome."
4. Strategy visual_direction from Agent 2 included
5. **Filter Instagram only** — only generate images for ideas where `channel === 'instagram'` (TikTok is video, no generated images needed)

- [ ] **Step 2: Commit**

```bash
git add n8n/nodes-v2/14-prep-image-prompts-v2.js
git commit -m "feat: improve image prompts with full context + references + flexible palette"
```

---

## Task 11: Workflow 8 — Performance Collector

**Files:**
- Create: `n8n/nodes-v2/w8-performance-collector.js`
- Create: `n8n/workflows/workflow-8-performance-collector.json`

- [ ] **Step 1: Write the workflow nodes**

Workflow 8 flow:
```
[Schedule Daily 10h] → [Config] → [Fetch posts with instagram_post_id]
  → [Filter: published 48h-7d ago] → [Instagram Graph API per post]
  → [Save to post_performance] → [Mark finalized if 7d+]
```

Note: Instagram Graph API integration requires the operator to configure the Facebook token. Without it, the workflow skips gracefully and the manual PostPerformanceForm remains the fallback.

- [ ] **Step 2: Create JSON template**
- [ ] **Step 3: Commit**

```bash
git add n8n/nodes-v2/w8-* n8n/workflows/workflow-8-performance-collector.json
git commit -m "feat: add Workflow 8 — daily performance collector"
```

---

## Task 12: Integration — Update n8n Workflow v3

This is the manual step of updating the live n8n workflow.

- [ ] **Step 1: Update Load Feedback → Agent Context Builder**

Replace code in n8n node with `n8n/nodes-v2/02-agent-context-builder.js`

- [ ] **Step 2: Update Prepare Copy → Multichannel**

Replace code with `n8n/nodes-v2/12-prep-copy-multichannel.js`

- [ ] **Step 3: Update Parse Copy → Multichannel**

Replace code with `n8n/nodes-v2/13-parse-copy-multichannel.js`

- [ ] **Step 4: Update Prepare Image Prompts → v2**

Replace code with `n8n/nodes-v2/14-prep-image-prompts-v2.js`

- [ ] **Step 5: Create Workflow 8 in n8n**

Import `n8n/workflows/workflow-8-performance-collector.json`

- [ ] **Step 6: Test pipeline end-to-end**

Execute Workflow 6 manually. Verify:
- Ideas saved with `channel` field (instagram + tiktok)
- `original_snapshot` populated
- Images connected to copy concept
- Style Profile in agent_outputs

- [ ] **Step 7: Publish Workflow 8**

Activate with daily schedule.

---

## Task 13: Final — Push + Deploy + Verify

- [ ] **Step 1: Build check**

```bash
npm run build
```

- [ ] **Step 2: Final commit**

```bash
git add -A
git commit -m "feat: MCIS v1 Memory Engine — complete implementation"
```

- [ ] **Step 3: Push + deploy**

```bash
git push origin master
```

- [ ] **Step 4: Verify dashboard pages**

- `/dashboard/references` — CRUD works
- `/dashboard/content` — channel tabs, instagram link input
- `/dashboard/brand` — still works

- [ ] **Step 5: Update Workflow 5 (Monthly Goals)**

Update the Agent Context Builder reference in Workflow 5 so Agent 0 also receives performance patterns. Copy the same `02-agent-context-builder.js` to the Load Feedback node in Workflow 5.

- [ ] **Step 6: Verify n8n workflows**

- Workflow 6 generates Instagram + TikTok ideas
- Workflow 8 runs daily (or skips gracefully if no Instagram token)
- Approve idea → edit diff captured → classified by Haiku
