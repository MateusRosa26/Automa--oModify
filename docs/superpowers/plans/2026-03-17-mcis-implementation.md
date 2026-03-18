# MCIS Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Modify Content Intelligence System (MCIS) — database tables, TypeScript types, server actions, and dashboard pages for the multi-agent content pipeline.

**Architecture:** New Supabase migration adds 5 tables (monthly_goals, content_cycles, generated_ideas, image_variations, agent_feedback) with RLS. TypeScript types mirror the schema. Server actions handle CRUD + approval/rejection flows. Two new dashboard sections: `/dashboard/goals` for monthly OKRs and expanded `/dashboard/ideas` for AI-generated content review with image variations and approval workflow.

**Tech Stack:** Next.js 16 + Supabase + Tailwind CSS 4 + Lucide React + date-fns + Recharts

**Spec:** `docs/superpowers/specs/2026-03-17-content-intelligence-system-design.md`

---

## File Map

| File | Responsibility |
|---|---|
| `supabase/migrations/002_mcis_schema.sql` | New enums, tables, RLS, indexes for MCIS |
| `src/types/database.ts` | Add MCIS row/insert types + extend Database interface |
| `src/app/actions/goals.ts` | Server actions: upsert/read monthly goals |
| `src/app/actions/cycles.ts` | Server actions: create/read/update content cycles |
| `src/app/actions/generated-ideas.ts` | Server actions: read + approve/reject generated ideas, promote to post |
| `src/app/actions/image-variations.ts` | Server actions: read + approve/reject image variations |
| `src/app/actions/agent-feedback.ts` | Server actions: create feedback entries |
| `src/app/dashboard/goals/page.tsx` | Page: monthly goals OKR editor |
| `src/components/goals/GoalsClient.tsx` | Client component: goals form + history |
| `src/components/goals/GoalCard.tsx` | Client component: single month goal display |
| `src/app/dashboard/content/page.tsx` | Page: AI-generated content review (new, separate from manual ideas) |
| `src/components/content/ContentReviewClient.tsx` | Client component: content cycle review with filters |
| `src/components/content/ContentDayGroup.tsx` | Client component: ideas grouped by scheduled date |
| `src/components/content/GeneratedIdeaCard.tsx` | Client component: single generated idea with image variations |
| `src/components/content/ImageVariationGrid.tsx` | Client component: 3 image variations side by side |
| `src/components/content/FeedbackModal.tsx` | Client component: rejection feedback form |
| `src/components/layout/Sidebar.tsx` | Modify: add Goals + Content nav items |

---

## Task 1: Database Migration — MCIS Schema

**Files:**
- Create: `supabase/migrations/002_mcis_schema.sql`

- [ ] **Step 1: Create the migration file**

```sql
-- ─── MCIS ENUMS ─────────────────────────────────────────────────────────────

CREATE TYPE cycle_status AS ENUM ('running', 'awaiting_approval', 'approved', 'completed', 'failed');
CREATE TYPE content_approval_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE content_format AS ENUM ('carousel', 'collage', 'single_image');

-- ─── MONTHLY GOALS ──────────────────────────────────────────────────────────

CREATE TABLE public.monthly_goals (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month                   date NOT NULL,
  followers_target        integer,
  reach_target            integer,
  engagement_rate_target  decimal(5,2),
  post_frequency          integer,
  strategic_context       text,
  content_priorities      text[] DEFAULT '{}',
  created_by              uuid REFERENCES public.users(id),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT monthly_goals_month_unique UNIQUE (month)
);

ALTER TABLE public.monthly_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "monthly_goals: admin/operator full access" ON public.monthly_goals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "monthly_goals: supervisor read" ON public.monthly_goals
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

CREATE TRIGGER monthly_goals_updated_at
  BEFORE UPDATE ON public.monthly_goals
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- ─── CONTENT CYCLES ─────────────────────────────────────────────────────────

CREATE TABLE public.content_cycles (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_start    date NOT NULL,
  cycle_end      date NOT NULL,
  goal_id        uuid REFERENCES public.monthly_goals(id),
  status         cycle_status NOT NULL DEFAULT 'running',
  agent_outputs  jsonb DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.content_cycles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "content_cycles: admin/operator full access" ON public.content_cycles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "content_cycles: supervisor read" ON public.content_cycles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

-- ─── GENERATED IDEAS ────────────────────────────────────────────────────────

CREATE TABLE public.generated_ideas (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id             uuid NOT NULL REFERENCES public.content_cycles(id) ON DELETE CASCADE,
  scheduled_date       date NOT NULL,
  recommendation_rank  integer NOT NULL,
  title                text NOT NULL,
  copy                 text NOT NULL,
  hashtags             text[] DEFAULT '{}',
  cta                  text,
  format               content_format,
  slide_structure      jsonb,
  target_persona       text,
  content_pillar       text,
  quality_review       jsonb,
  approval_status      content_approval_status NOT NULL DEFAULT 'pending',
  rejection_reasons    text[] DEFAULT '{}',
  rejection_notes      text,
  iteration_count      integer NOT NULL DEFAULT 0,
  promoted_post_id     uuid REFERENCES public.posts(id),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER generated_ideas_updated_at
  BEFORE UPDATE ON public.generated_ideas
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.generated_ideas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "generated_ideas: admin/operator full access" ON public.generated_ideas
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "generated_ideas: supervisor read" ON public.generated_ideas
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

-- ─── IMAGE VARIATIONS ───────────────────────────────────────────────────────

CREATE TABLE public.image_variations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id           uuid NOT NULL REFERENCES public.generated_ideas(id) ON DELETE CASCADE,
  variation_number  integer NOT NULL,
  image_url         text NOT NULL,
  prompt_used       text,
  format            content_format,
  approval_status   content_approval_status NOT NULL DEFAULT 'pending',
  rejection_reasons text[] DEFAULT '{}',
  rejection_notes   text,
  iteration_count   integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER image_variations_updated_at
  BEFORE UPDATE ON public.image_variations
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.image_variations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "image_variations: admin/operator full access" ON public.image_variations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "image_variations: supervisor read" ON public.image_variations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );

-- ─── AGENT FEEDBACK ─────────────────────────────────────────────────────────

CREATE TABLE public.agent_feedback (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type    text NOT NULL CHECK (entity_type IN ('idea', 'image')),
  entity_id      uuid NOT NULL,
  feedback_type  text[] DEFAULT '{}',
  feedback_notes text,
  reviewed_by    uuid REFERENCES public.users(id),
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_agent_feedback_entity ON public.agent_feedback (entity_type, entity_id);

ALTER TABLE public.agent_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agent_feedback: admin/operator full access" ON public.agent_feedback
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'operator'))
  );

CREATE POLICY "agent_feedback: supervisor read" ON public.agent_feedback
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'supervisor')
  );
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/002_mcis_schema.sql
git commit -m "feat: add MCIS database schema migration"
```

---

## Task 2: TypeScript Types — MCIS

**Files:**
- Modify: `src/types/database.ts`

- [ ] **Step 1: Add new type aliases and row interfaces**

Add after the existing `IdeaStatus` type (line 5):

```typescript
export type CycleStatus = 'running' | 'awaiting_approval' | 'approved' | 'completed' | 'failed'
export type ContentApprovalStatus = 'pending' | 'approved' | 'rejected'
export type ContentFormat = 'carousel' | 'collage' | 'single_image'
```

Add after the `AuditLogRow` interface (after line 79):

```typescript
export interface MonthlyGoalRow {
  id: string
  month: string
  followers_target: number | null
  reach_target: number | null
  engagement_rate_target: number | null
  post_frequency: number | null
  strategic_context: string | null
  content_priorities: string[]
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface ContentCycleRow {
  id: string
  cycle_start: string
  cycle_end: string
  goal_id: string | null
  status: CycleStatus
  agent_outputs: Record<string, unknown>
  created_at: string
}

export interface GeneratedIdeaRow {
  id: string
  cycle_id: string
  scheduled_date: string
  recommendation_rank: number
  title: string
  copy: string
  hashtags: string[]
  cta: string | null
  format: ContentFormat | null
  slide_structure: Record<string, unknown> | null
  target_persona: string | null
  content_pillar: string | null
  quality_review: Record<string, unknown> | null
  approval_status: ContentApprovalStatus
  rejection_reasons: string[]
  rejection_notes: string | null
  iteration_count: number
  promoted_post_id: string | null
  created_at: string
  updated_at: string
}

export interface ImageVariationRow {
  id: string
  idea_id: string
  variation_number: number
  image_url: string
  prompt_used: string | null
  format: ContentFormat | null
  approval_status: ContentApprovalStatus
  rejection_reasons: string[]
  rejection_notes: string | null
  iteration_count: number
  created_at: string
  updated_at: string
}

export interface AgentFeedbackRow {
  id: string
  entity_type: 'idea' | 'image'
  entity_id: string
  feedback_type: string[]
  feedback_notes: string | null
  reviewed_by: string | null
  created_at: string
}
```

- [ ] **Step 2: Add insert types**

Add after the `AuditLogInsert` interface (after line 108):

```typescript
export interface MonthlyGoalInsert {
  month: string
  followers_target?: number | null
  reach_target?: number | null
  engagement_rate_target?: number | null
  post_frequency?: number | null
  strategic_context?: string | null
  content_priorities?: string[]
  created_by?: string | null
}

export interface AgentFeedbackInsert {
  entity_type: 'idea' | 'image'
  entity_id: string
  feedback_type?: string[]
  feedback_notes?: string | null
  reviewed_by?: string | null
}
```

- [ ] **Step 3: Extend the Database interface**

Add inside `Tables` in the `Database` interface (after the `audit_log` entry):

```typescript
monthly_goals: {
  Row: MonthlyGoalRow
  Insert: MonthlyGoalInsert
  Update: Partial<MonthlyGoalInsert>
  Relationships: []
}
content_cycles: {
  Row: ContentCycleRow
  Insert: { cycle_start: string; cycle_end: string; goal_id?: string | null; status?: CycleStatus; agent_outputs?: Record<string, unknown> }
  Update: Partial<{ status: CycleStatus; agent_outputs: Record<string, unknown> }>
  Relationships: []
}
generated_ideas: {
  Row: GeneratedIdeaRow
  Insert: Omit<GeneratedIdeaRow, 'id' | 'created_at' | 'approval_status' | 'rejection_reasons' | 'rejection_notes' | 'iteration_count' | 'promoted_post_id'>
  Update: Partial<{ approval_status: ContentApprovalStatus; rejection_reasons: string[]; rejection_notes: string; iteration_count: number; promoted_post_id: string }>
  Relationships: []
}
image_variations: {
  Row: ImageVariationRow
  Insert: Omit<ImageVariationRow, 'id' | 'created_at' | 'approval_status' | 'rejection_reasons' | 'rejection_notes' | 'iteration_count'>
  Update: Partial<{ approval_status: ContentApprovalStatus; rejection_reasons: string[]; rejection_notes: string; iteration_count: number }>
  Relationships: []
}
agent_feedback: {
  Row: AgentFeedbackRow
  Insert: AgentFeedbackInsert
  Update: never
  Relationships: []
}
```

- [ ] **Step 4: Commit**

```bash
git add src/types/database.ts
git commit -m "feat: add MCIS TypeScript types"
```

---

## Task 3: Server Actions — Monthly Goals

**Files:**
- Create: `src/app/actions/goals.ts`

- [ ] **Step 1: Create goals server actions**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { MonthlyGoalRow } from '@/types/database'

export async function upsertMonthlyGoal(formData: {
  month: string
  followers_target: number | null
  reach_target: number | null
  engagement_rate_target: number | null
  post_frequency: number | null
  strategic_context: string | null
  content_priorities: string[]
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Normalize month to first day
  const monthDate = new Date(formData.month)
  const normalizedMonth = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}-01`

  const { data: goal, error } = await supabase.from('monthly_goals').upsert(
    {
      month: normalizedMonth,
      followers_target: formData.followers_target,
      reach_target: formData.reach_target,
      engagement_rate_target: formData.engagement_rate_target,
      post_frequency: formData.post_frequency,
      strategic_context: formData.strategic_context,
      content_priorities: formData.content_priorities,
      created_by: user.id,
    },
    { onConflict: 'month' }
  ).select('id').single()

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `upserted monthly goal for ${normalizedMonth}`,
    entity_type: 'monthly_goals',
    entity_id: (goal as { id: string }).id,
  })

  revalidatePath('/dashboard/goals')
}

export async function getMonthlyGoals(): Promise<MonthlyGoalRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('monthly_goals')
    .select('*')
    .order('month', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as MonthlyGoalRow[]) ?? []
}

export async function getCurrentMonthGoal(): Promise<MonthlyGoalRow | null> {
  const supabase = await createClient()
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

  const { data, error } = await supabase
    .from('monthly_goals')
    .select('*')
    .eq('month', currentMonth)
    .single()

  if (error && error.code !== 'PGRST116') throw new Error(error.message)
  return (data as MonthlyGoalRow | null) ?? null
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/actions/goals.ts
git commit -m "feat: add monthly goals server actions"
```

---

## Task 4: Server Actions — Content Cycles

**Files:**
- Create: `src/app/actions/cycles.ts`

- [ ] **Step 1: Create cycles server actions**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { ContentCycleRow, CycleStatus } from '@/types/database'

export async function createCycle(data: {
  cycleStart: string
  cycleEnd: string
  goalId: string | null
}): Promise<string> {
  const supabase = await createClient()

  const { data: cycle, error } = await supabase.from('content_cycles').insert({
    cycle_start: data.cycleStart,
    cycle_end: data.cycleEnd,
    goal_id: data.goalId,
    status: 'running',
  }).select('id').single()

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/content')
  return (cycle as { id: string }).id
}

export async function updateCycleStatus(cycleId: string, status: CycleStatus, agentOutputs?: Record<string, unknown>) {
  const supabase = await createClient()

  const updateData: Record<string, unknown> = { status }
  if (agentOutputs) updateData.agent_outputs = agentOutputs

  const { error } = await supabase
    .from('content_cycles')
    .update(updateData)
    .eq('id', cycleId)

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/content')
}

export async function getCycles(limit = 10): Promise<ContentCycleRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_cycles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw new Error(error.message)
  return (data as ContentCycleRow[]) ?? []
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/actions/cycles.ts
git commit -m "feat: add content cycles server actions"
```

---

## Task 5: Server Actions — Generated Ideas & Image Variations

**Files:**
- Create: `src/app/actions/generated-ideas.ts`
- Create: `src/app/actions/image-variations.ts`
- Create: `src/app/actions/agent-feedback.ts`

- [ ] **Step 1: Create generated ideas server actions**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { GeneratedIdeaRow, ContentApprovalStatus } from '@/types/database'

export async function getIdeasByCycle(cycleId: string): Promise<GeneratedIdeaRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('generated_ideas')
    .select('*')
    .eq('cycle_id', cycleId)
    .order('scheduled_date', { ascending: true })
    .order('recommendation_rank', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as GeneratedIdeaRow[]) ?? []
}

export async function updateIdeaApproval(
  ideaId: string,
  status: ContentApprovalStatus,
  rejectionReasons?: string[],
  rejectionNotes?: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const updateData: Record<string, unknown> = { approval_status: status }
  if (status === 'rejected') {
    updateData.rejection_reasons = rejectionReasons ?? []
    updateData.rejection_notes = rejectionNotes ?? null

    // Fetch current iteration_count and increment
    const { data: current } = await supabase
      .from('generated_ideas')
      .select('iteration_count')
      .eq('id', ideaId)
      .single()
    updateData.iteration_count = ((current as { iteration_count: number } | null)?.iteration_count ?? 0) + 1
  }

  const { error } = await supabase
    .from('generated_ideas')
    .update(updateData)
    .eq('id', ideaId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `${status} generated idea`,
    entity_type: 'generated_ideas',
    entity_id: ideaId,
  })

  revalidatePath('/dashboard/content')
}

export async function promoteGeneratedIdeaToPost(ideaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: idea } = await supabase
    .from('generated_ideas')
    .select('title, copy, scheduled_date, format')
    .eq('id', ideaId)
    .single()

  if (!idea) throw new Error('Idea not found')
  const typedIdea = idea as { title: string; copy: string; scheduled_date: string; format: string | null }

  const { data: post, error } = await supabase.from('posts').insert({
    title: typedIdea.title,
    platforms: ['instagram'],
    status: 'draft',
    scheduled_at: typedIdea.scheduled_date ? new Date(typedIdea.scheduled_date).toISOString() : null,
    sync_source: 'dashboard',
    created_by: user.id,
  }).select('id').single()

  if (error) throw new Error(error.message)

  const postId = (post as { id: string }).id

  await supabase
    .from('generated_ideas')
    .update({ approval_status: 'approved', promoted_post_id: postId })
    .eq('id', ideaId)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'promoted generated idea to post',
    entity_type: 'posts',
    entity_id: postId,
  })

  revalidatePath('/dashboard/content')
  revalidatePath('/dashboard/calendar')
}
```

- [ ] **Step 2: Create image variations server actions**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { ImageVariationRow, ContentApprovalStatus } from '@/types/database'

export async function getImageVariations(ideaId: string): Promise<ImageVariationRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('image_variations')
    .select('*')
    .eq('idea_id', ideaId)
    .order('variation_number', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as ImageVariationRow[]) ?? []
}

export async function updateImageApproval(
  imageId: string,
  status: ContentApprovalStatus,
  rejectionReasons?: string[],
  rejectionNotes?: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const updateData: Record<string, unknown> = { approval_status: status }
  if (status === 'rejected') {
    updateData.rejection_reasons = rejectionReasons ?? []
    updateData.rejection_notes = rejectionNotes ?? null

    const { data: current } = await supabase
      .from('image_variations')
      .select('iteration_count')
      .eq('id', imageId)
      .single()
    updateData.iteration_count = ((current as { iteration_count: number } | null)?.iteration_count ?? 0) + 1
  }

  const { error } = await supabase
    .from('image_variations')
    .update(updateData)
    .eq('id', imageId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `${status} image variation`,
    entity_type: 'image_variations',
    entity_id: imageId,
  })

  revalidatePath('/dashboard/content')
}
```

- [ ] **Step 3: Create agent feedback server actions**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function submitFeedback(data: {
  entityType: 'idea' | 'image'
  entityId: string
  feedbackType: string[]
  feedbackNotes: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('agent_feedback').insert({
    entity_type: data.entityType,
    entity_id: data.entityId,
    feedback_type: data.feedbackType,
    feedback_notes: data.feedbackNotes || null,
    reviewed_by: user.id,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/content')
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/actions/generated-ideas.ts src/app/actions/image-variations.ts src/app/actions/agent-feedback.ts
git commit -m "feat: add MCIS server actions for ideas, images, and feedback"
```

---

## Task 6: Dashboard — Goals Page

**Files:**
- Create: `src/app/dashboard/goals/page.tsx`
- Create: `src/components/goals/GoalsClient.tsx`
- Create: `src/components/goals/GoalCard.tsx`

- [ ] **Step 1: Create goals page (server component)**

```tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { GoalsClient } from '@/components/goals/GoalsClient'
import type { MonthlyGoalRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: goalsData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('monthly_goals').select('*').order('month', { ascending: false }),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  return (
    <GoalsClient
      goals={(goalsData as MonthlyGoalRow[]) ?? []}
      canEdit={canEdit}
    />
  )
}
```

- [ ] **Step 2: Create GoalsClient component**

```tsx
'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { GoalCard } from '@/components/goals/GoalCard'
import { upsertMonthlyGoal } from '@/app/actions/goals'
import type { MonthlyGoalRow } from '@/types/database'

interface GoalsClientProps {
  goals: MonthlyGoalRow[]
  canEdit: boolean
}

export function GoalsClient({ goals, canEdit }: GoalsClientProps) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const currentGoal = goals.find(g => g.month.startsWith(currentMonth))

  const [form, setForm] = useState({
    month: currentMonth,
    followers_target: currentGoal?.followers_target ?? '',
    reach_target: currentGoal?.reach_target ?? '',
    engagement_rate_target: currentGoal?.engagement_rate_target ?? '',
    post_frequency: currentGoal?.post_frequency ?? '',
    strategic_context: currentGoal?.strategic_context ?? '',
    content_priorities: currentGoal?.content_priorities?.join(', ') ?? '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await upsertMonthlyGoal({
        month: form.month + '-01',
        followers_target: form.followers_target ? Number(form.followers_target) : null,
        reach_target: form.reach_target ? Number(form.reach_target) : null,
        engagement_rate_target: form.engagement_rate_target ? Number(form.engagement_rate_target) : null,
        post_frequency: form.post_frequency ? Number(form.post_frequency) : null,
        strategic_context: form.strategic_context || null,
        content_priorities: form.content_priorities
          ? form.content_priorities.split(',').map(s => s.trim()).filter(Boolean)
          : [],
      })
      setShowForm(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Metas Mensais</h1>
          <p className="text-gray-500 text-sm mt-1">OKRs definidos pelo sistema de agentes ou pela equipe</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowForm(s => !s)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            {currentGoal ? 'Editar mês atual' : 'Definir metas'}
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-5 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Mês</label>
              <input
                type="month"
                value={form.month}
                onChange={e => setForm(f => ({ ...f, month: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Meta de seguidores</label>
              <input
                type="number"
                value={form.followers_target}
                onChange={e => setForm(f => ({ ...f, followers_target: e.target.value }))}
                placeholder="ex: 15000"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Meta de alcance</label>
              <input
                type="number"
                value={form.reach_target}
                onChange={e => setForm(f => ({ ...f, reach_target: e.target.value }))}
                placeholder="ex: 80000"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Taxa de engajamento (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.engagement_rate_target}
                onChange={e => setForm(f => ({ ...f, engagement_rate_target: e.target.value }))}
                placeholder="ex: 4.5"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Frequência de posts/mês</label>
              <input
                type="number"
                value={form.post_frequency}
                onChange={e => setForm(f => ({ ...f, post_frequency: e.target.value }))}
                placeholder="ex: 20"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Prioridades de conteúdo (separadas por vírgula)</label>
              <input
                type="text"
                value={form.content_priorities}
                onChange={e => setForm(f => ({ ...f, content_priorities: e.target.value }))}
                placeholder="ex: Descoberta, Brasilidade, Lifestyle"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Contexto estratégico</label>
            <textarea
              value={form.strategic_context}
              onChange={e => setForm(f => ({ ...f, strategic_context: e.target.value }))}
              placeholder="ex: Mês de lançamento coleção verão — priorizar beachwear"
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Salvando…' : 'Salvar metas'}
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-base">Nenhuma meta definida ainda</p>
          <p className="text-sm mt-1">As metas são definidas automaticamente pelo Agente de Metas ou manualmente aqui.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map(goal => (
            <GoalCard key={goal.id} goal={goal} isCurrent={goal.month.startsWith(currentMonth)} />
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create GoalCard component**

```tsx
'use client'

import { useState } from 'react'
import { ChevronDown, Target, Users, Eye, TrendingUp, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { MonthlyGoalRow } from '@/types/database'

interface GoalCardProps {
  goal: MonthlyGoalRow
  isCurrent: boolean
}

export function GoalCard({ goal, isCurrent }: GoalCardProps) {
  const [expanded, setExpanded] = useState(isCurrent)

  const monthLabel = format(new Date(goal.month + 'T12:00:00'), 'MMMM yyyy', { locale: ptBR })

  return (
    <div className={`bg-white border rounded-xl shadow-sm ${isCurrent ? 'border-blue-300 ring-1 ring-blue-100' : 'border-gray-200'}`}>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-gray-900 capitalize">{monthLabel}</h3>
            {isCurrent && (
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Mês atual</span>
            )}
          </div>
          <button onClick={() => setExpanded(e => !e)} className="text-gray-400 hover:text-gray-600">
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-6 mt-3 text-sm">
          {goal.followers_target && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <Users className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.followers_target.toLocaleString('pt-BR')} seguidores</span>
            </div>
          )}
          {goal.reach_target && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <Eye className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.reach_target.toLocaleString('pt-BR')} alcance</span>
            </div>
          )}
          {goal.engagement_rate_target && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <TrendingUp className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.engagement_rate_target}% engajamento</span>
            </div>
          )}
          {goal.post_frequency && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.post_frequency} posts/mês</span>
            </div>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-3">
          {goal.strategic_context && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Contexto estratégico</p>
              <p className="text-sm text-gray-700">{goal.strategic_context}</p>
            </div>
          )}
          {goal.content_priorities.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1.5">Prioridades de conteúdo</p>
              <div className="flex flex-wrap gap-1.5">
                {goal.content_priorities.map((p, i) => (
                  <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/goals/page.tsx src/components/goals/GoalsClient.tsx src/components/goals/GoalCard.tsx
git commit -m "feat: add monthly goals dashboard page"
```

---

## Task 7: Dashboard — Content Review Page

**Files:**
- Create: `src/app/dashboard/content/page.tsx`
- Create: `src/components/content/ContentReviewClient.tsx`
- Create: `src/components/content/ContentDayGroup.tsx`
- Create: `src/components/content/GeneratedIdeaCard.tsx`
- Create: `src/components/content/ImageVariationGrid.tsx`
- Create: `src/components/content/FeedbackModal.tsx`

- [ ] **Step 1: Create content review page (server component)**

```tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ContentReviewClient } from '@/components/content/ContentReviewClient'
import type { ContentCycleRow, GeneratedIdeaRow, ImageVariationRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function ContentPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: cyclesData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('content_cycles').select('*').order('created_at', { ascending: false }).limit(5),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false
  const cycles = (cyclesData as ContentCycleRow[]) ?? []

  // Load ideas and images for the most recent cycle
  let ideas: GeneratedIdeaRow[] = []
  let imagesByIdea: Record<string, ImageVariationRow[]> = {}

  if (cycles.length > 0) {
    const latestCycleId = cycles[0].id

    const [{ data: ideasData }, { data: imagesData }] = await Promise.all([
      supabase
        .from('generated_ideas')
        .select('*')
        .eq('cycle_id', latestCycleId)
        .order('scheduled_date', { ascending: true })
        .order('recommendation_rank', { ascending: true }),
      supabase
        .from('image_variations')
        .select('*, generated_ideas!inner(cycle_id)')
        .eq('generated_ideas.cycle_id', latestCycleId)
        .order('variation_number', { ascending: true }),
    ])

    ideas = (ideasData as GeneratedIdeaRow[]) ?? []

    for (const img of (imagesData as (ImageVariationRow & { generated_ideas: { cycle_id: string } })[]) ?? []) {
      if (!imagesByIdea[img.idea_id]) imagesByIdea[img.idea_id] = []
      imagesByIdea[img.idea_id].push(img)
    }
  }

  return (
    <ContentReviewClient
      cycles={cycles}
      ideas={ideas}
      imagesByIdea={imagesByIdea}
      canEdit={canEdit}
    />
  )
}
```

- [ ] **Step 2: Create ContentReviewClient component**

```tsx
'use client'

import { useState } from 'react'
import { ContentDayGroup } from '@/components/content/ContentDayGroup'
import type { ContentCycleRow, GeneratedIdeaRow, ImageVariationRow, ContentApprovalStatus } from '@/types/database'

const STATUS_COLORS: Record<string, string> = {
  running: 'bg-blue-100 text-blue-700',
  awaiting_approval: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  completed: 'bg-gray-100 text-gray-700',
  failed: 'bg-red-100 text-red-700',
}

const STATUS_LABELS: Record<string, string> = {
  running: 'Em execução',
  awaiting_approval: 'Aguardando aprovação',
  approved: 'Aprovado',
  completed: 'Concluído',
  failed: 'Falhou',
}

interface ContentReviewClientProps {
  cycles: ContentCycleRow[]
  ideas: GeneratedIdeaRow[]
  imagesByIdea: Record<string, ImageVariationRow[]>
  canEdit: boolean
}

export function ContentReviewClient({ cycles, ideas, imagesByIdea, canEdit }: ContentReviewClientProps) {
  const [filterStatus, setFilterStatus] = useState<ContentApprovalStatus | 'all'>('all')

  const filteredIdeas = ideas.filter(idea => {
    if (filterStatus !== 'all' && idea.approval_status !== filterStatus) return false
    return true
  })

  // Group ideas by scheduled_date
  const ideasByDate: Record<string, GeneratedIdeaRow[]> = {}
  for (const idea of filteredIdeas) {
    const date = idea.scheduled_date
    if (!ideasByDate[date]) ideasByDate[date] = []
    ideasByDate[date].push(idea)
  }

  const sortedDates = Object.keys(ideasByDate).sort()
  const currentCycle = cycles[0] ?? null

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Conteúdo Gerado</h1>
          <p className="text-gray-500 text-sm mt-1">Revise e aprove o conteúdo criado pelos agentes de IA</p>
        </div>
        {currentCycle && (
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[currentCycle.status]}`}>
            {STATUS_LABELS[currentCycle.status]}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 mb-5">
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as ContentApprovalStatus | 'all')}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Todos os status</option>
          <option value="pending">Pendente</option>
          <option value="approved">Aprovado</option>
          <option value="rejected">Reprovado</option>
        </select>
        <span className="text-sm text-gray-400">
          {filteredIdeas.length} ideia{filteredIdeas.length !== 1 ? 's' : ''} em {sortedDates.length} dia{sortedDates.length !== 1 ? 's' : ''}
        </span>
      </div>

      {sortedDates.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-base">Nenhum conteúdo gerado ainda</p>
          <p className="text-sm mt-1">O conteúdo será gerado automaticamente pelo ciclo quinzenal de agentes.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedDates.map(date => (
            <ContentDayGroup
              key={date}
              date={date}
              ideas={ideasByDate[date]}
              imagesByIdea={imagesByIdea}
              canEdit={canEdit}
            />
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create ContentDayGroup component**

```tsx
'use client'

import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { GeneratedIdeaCard } from '@/components/content/GeneratedIdeaCard'
import type { GeneratedIdeaRow, ImageVariationRow } from '@/types/database'

interface ContentDayGroupProps {
  date: string
  ideas: GeneratedIdeaRow[]
  imagesByIdea: Record<string, ImageVariationRow[]>
  canEdit: boolean
}

export function ContentDayGroup({ date, ideas, imagesByIdea, canEdit }: ContentDayGroupProps) {
  const dateLabel = format(new Date(date + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: ptBR })
  const recommended = ideas.find(i => i.recommendation_rank === 1)
  const fallbacks = ideas.filter(i => i.recommendation_rank > 1)

  return (
    <div>
      <h2 className="text-sm font-semibold text-gray-700 mb-3 capitalize">{dateLabel}</h2>

      {recommended && (
        <GeneratedIdeaCard
          idea={recommended}
          images={imagesByIdea[recommended.id] ?? []}
          canEdit={canEdit}
          isRecommended
        />
      )}

      {fallbacks.length > 0 && (
        <details className="mt-2">
          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
            +{fallbacks.length} alternativa{fallbacks.length > 1 ? 's' : ''}
          </summary>
          <div className="mt-2 space-y-2">
            {fallbacks.map(idea => (
              <GeneratedIdeaCard
                key={idea.id}
                idea={idea}
                images={imagesByIdea[idea.id] ?? []}
                canEdit={canEdit}
                isRecommended={false}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Create GeneratedIdeaCard component**

```tsx
'use client'

import { useState } from 'react'
import { ChevronDown, Check, X, ArrowUpRight, Star, AlertTriangle } from 'lucide-react'
import { ImageVariationGrid } from '@/components/content/ImageVariationGrid'
import { FeedbackModal } from '@/components/content/FeedbackModal'
import { promoteGeneratedIdeaToPost, updateIdeaApproval } from '@/app/actions/generated-ideas'
import type { GeneratedIdeaRow, ImageVariationRow } from '@/types/database'

const APPROVAL_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

const APPROVAL_LABELS: Record<string, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Reprovado',
}

const FORMAT_LABELS: Record<string, string> = {
  carousel: 'Carrossel',
  collage: 'Colagem',
  single_image: 'Imagem única',
}

interface GeneratedIdeaCardProps {
  idea: GeneratedIdeaRow
  images: ImageVariationRow[]
  canEdit: boolean
  isRecommended: boolean
}

export function GeneratedIdeaCard({ idea, images, canEdit, isRecommended }: GeneratedIdeaCardProps) {
  const [expanded, setExpanded] = useState(isRecommended)
  const [showFeedback, setShowFeedback] = useState(false)
  const [promoting, setPromoting] = useState(false)

  async function handleApprove() {
    if (!canEdit) return
    setPromoting(true)
    try {
      await promoteGeneratedIdeaToPost(idea.id)
    } finally {
      setPromoting(false)
    }
  }

  async function handleReject(reasons: string[], notes: string) {
    await updateIdeaApproval(idea.id, 'rejected', reasons, notes)
    setShowFeedback(false)
  }

  return (
    <div className={`bg-white border rounded-xl shadow-sm ${isRecommended ? 'border-blue-200' : 'border-gray-200'}`}>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isRecommended && <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />}
              <h3 className="text-sm font-semibold text-gray-900">{idea.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${APPROVAL_COLORS[idea.approval_status]}`}>
                {APPROVAL_LABELS[idea.approval_status]}
              </span>
              {idea.format && (
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                  {FORMAT_LABELS[idea.format] ?? idea.format}
                </span>
              )}
              {idea.content_pillar && (
                <span className="text-xs text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                  {idea.content_pillar}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 mt-1.5 line-clamp-2">{idea.copy}</p>
          </div>
          <button onClick={() => setExpanded(e => !e)} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {idea.quality_review && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Revisor de qualidade sinalizou alertas — veja os detalhes abaixo</span>
          </div>
        )}

        {canEdit && idea.approval_status === 'pending' && (
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={handleApprove}
              disabled={promoting}
              className="text-xs bg-green-600 hover:bg-green-700 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {promoting ? '…' : 'Aprovar e promover'}
            </button>
            <button
              onClick={() => setShowFeedback(true)}
              className="text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-2.5 py-1 rounded-lg flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Reprovar
            </button>
          </div>
        )}

        {idea.approval_status === 'approved' && idea.promoted_post_id && (
          <div className="flex items-center gap-1.5 mt-3 text-xs text-green-700">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Promovido para calendário
          </div>
        )}
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-4">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">Copy completo</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{idea.copy}</p>
          </div>

          {idea.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {idea.hashtags.map((h, i) => (
                <span key={i} className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{h}</span>
              ))}
            </div>
          )}

          {idea.cta && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">CTA</p>
              <p className="text-sm text-gray-700">{idea.cta}</p>
            </div>
          )}

          {idea.target_persona && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Persona alvo</p>
              <p className="text-sm text-gray-700">{idea.target_persona}</p>
            </div>
          )}

          {idea.quality_review && (
            <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
              <p className="text-xs font-medium text-amber-700 mb-1">Alerta do Revisor de Qualidade</p>
              <pre className="text-xs text-amber-600 whitespace-pre-wrap">{JSON.stringify(idea.quality_review, null, 2)}</pre>
            </div>
          )}

          {images.length > 0 && (
            <ImageVariationGrid images={images} canEdit={canEdit} />
          )}

          {idea.rejection_notes && (
            <div className="bg-red-50 border border-red-100 rounded-lg p-3">
              <p className="text-xs font-medium text-red-700 mb-1">Motivo da reprovação</p>
              <p className="text-sm text-red-600">{idea.rejection_notes}</p>
              {idea.rejection_reasons.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {idea.rejection_reasons.map((r, i) => (
                    <span key={i} className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">{r}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showFeedback && (
        <FeedbackModal
          entityType="idea"
          entityId={idea.id}
          onSubmit={handleReject}
          onClose={() => setShowFeedback(false)}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 5: Create ImageVariationGrid component**

```tsx
'use client'

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { updateImageApproval } from '@/app/actions/image-variations'
import { FeedbackModal } from '@/components/content/FeedbackModal'
import type { ImageVariationRow } from '@/types/database'

const APPROVAL_BORDERS: Record<string, string> = {
  pending: 'border-gray-200',
  approved: 'border-green-400 ring-1 ring-green-100',
  rejected: 'border-red-300 opacity-60',
}

interface ImageVariationGridProps {
  images: ImageVariationRow[]
  canEdit: boolean
}

export function ImageVariationGrid({ images, canEdit }: ImageVariationGridProps) {
  const [feedbackImage, setFeedbackImage] = useState<string | null>(null)

  async function handleApproveImage(imageId: string) {
    await updateImageApproval(imageId, 'approved')
  }

  async function handleRejectImage(reasons: string[], notes: string) {
    if (!feedbackImage) return
    await updateImageApproval(feedbackImage, 'rejected', reasons, notes)
    setFeedbackImage(null)
  }

  return (
    <div>
      <p className="text-xs font-medium text-gray-500 mb-2">Variações de imagem</p>
      <div className="grid grid-cols-3 gap-3">
        {images.map(img => (
          <div key={img.id} className={`border rounded-lg overflow-hidden ${APPROVAL_BORDERS[img.approval_status]}`}>
            <div className="aspect-square bg-gray-100 relative">
              <img
                src={img.image_url}
                alt={`Variação ${img.variation_number}`}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-1.5 left-1.5 text-xs bg-black/60 text-white px-1.5 py-0.5 rounded">
                #{img.variation_number}
              </span>
            </div>
            {canEdit && img.approval_status === 'pending' && (
              <div className="flex border-t border-gray-100">
                <button
                  onClick={() => handleApproveImage(img.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-green-700 hover:bg-green-50"
                >
                  <Check className="w-3 h-3" /> Aprovar
                </button>
                <button
                  onClick={() => setFeedbackImage(img.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-red-700 hover:bg-red-50 border-l border-gray-100"
                >
                  <X className="w-3 h-3" /> Reprovar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {feedbackImage && (
        <FeedbackModal
          entityType="image"
          entityId={feedbackImage}
          onSubmit={handleRejectImage}
          onClose={() => setFeedbackImage(null)}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 6: Create FeedbackModal component**

```tsx
'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { submitFeedback } from '@/app/actions/agent-feedback'

const FEEDBACK_OPTIONS = [
  'tom errado',
  'imagem fora da paleta',
  'tema não relevante',
  'copy muito longo',
  'ideia já usada',
  'outro',
]

interface FeedbackModalProps {
  entityType: 'idea' | 'image'
  entityId: string
  onSubmit: (reasons: string[], notes: string) => Promise<void>
  onClose: () => void
}

export function FeedbackModal({ entityType, entityId, onSubmit, onClose }: FeedbackModalProps) {
  const [selected, setSelected] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function toggleOption(option: string) {
    setSelected(prev =>
      prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selected.length === 0 && !notes.trim()) return
    setSubmitting(true)
    try {
      await submitFeedback({
        entityType,
        entityId,
        feedbackType: selected,
        feedbackNotes: notes,
      })
      await onSubmit(selected, notes)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">
            Reprovar {entityType === 'idea' ? 'ideia' : 'imagem'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Motivo (selecione um ou mais)</p>
            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_OPTIONS.map(option => (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleOption(option)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    selected.includes(option)
                      ? 'bg-red-100 border-red-300 text-red-700'
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Detalhes (opcional)</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Descreva o que precisa mudar…"
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || (selected.length === 0 && !notes.trim())}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {submitting ? 'Enviando…' : 'Reprovar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 7: Commit**

```bash
git add src/app/dashboard/content/page.tsx src/components/content/
git commit -m "feat: add AI content review dashboard page"
```

---

## Task 8: Update Sidebar Navigation

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Add Goals and Content nav items**

Add `Target` and `Sparkles` to the lucide-react imports. Add two new entries to `navItems` array after the Ideas entry:

```typescript
{ href: '/dashboard/goals', label: 'Metas', icon: Target },
{ href: '/dashboard/content', label: 'Conteúdo IA', icon: Sparkles },
```

- [ ] **Step 2: Commit**

```bash
git add src/components/layout/Sidebar.tsx
git commit -m "feat: add Goals and AI Content nav items to sidebar"
```

---

## Task 9: Verify Build

- [ ] **Step 1: Run lint**

```bash
npm run lint
```

Expected: no errors

- [ ] **Step 2: Run build**

```bash
npm run build
```

Expected: build succeeds with no type errors

- [ ] **Step 3: Fix any issues found, commit fixes**

---

## Next Steps (separate plan — n8n workflows)

After this implementation is complete, the next phase is configuring the n8n workflows that power the agent pipeline. This is done in the n8n Cloud UI, not in code. The spec at `docs/superpowers/specs/2026-03-17-content-intelligence-system-design.md` sections 3-4 define the exact agent flow, inputs, outputs, and orchestration logic.
