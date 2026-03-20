# Dashboard Interactions Improvement Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix broken interactions, add missing CRUD operations, and add error handling across all dashboard pages.

**Architecture:** Server actions (`'use server'`) handle all mutations via Supabase. Client components use `useState` for forms and `toast()` from Sonner for feedback. All mutations call `revalidatePath()` to refresh data. `<Toaster />` is already mounted in `src/app/dashboard/layout.tsx`. No test framework — verification is `tsc --noEmit` + `next build` + manual browser check.

**Tech Stack:** Next.js 16, React 19, Supabase, shadcn/ui, Sonner (toasts), Lucide icons, TypeScript

**Verification pattern (run after every task):**
```bash
npx tsc --noEmit && npx next build
```

---

## File Structure

### Files to Modify
- `src/app/actions/posts.ts` — add `updatePost()` action
- `src/app/actions/ideas.ts` — add `deleteIdea()` action
- `src/app/auth/callback/route.ts` — add error handling
- `src/components/calendar/PostCard.tsx` — add edit button, accept `users` prop
- `src/components/calendar/CalendarView.tsx` — pass `users` to PostCard
- `src/components/brand/BrandContextEditor.tsx` — add catch block
- `src/components/goals/GoalsClient.tsx` — add empty-form validation
- `src/components/content/PostPerformanceForm.tsx` — add catch block
- `src/components/content/GeneratedIdeaCard.tsx` — add catch blocks
- `src/components/references/ReferencesClient.tsx` — add edit modal + catch blocks
- `src/components/layout/IconRailSidebar.tsx` — remove Settings link, add logout error handling

### Files to Create
- `src/components/calendar/EditPostModal.tsx` — modal for editing existing posts
- `src/components/references/EditReferenceModal.tsx` — modal for editing references

### Files NOT modified (already have full error handling)
- `src/components/ideas/IdeaCard.tsx` — already has try/catch + toast on all handlers
- `src/components/ideas/IdeasClient.tsx` — already passes canEdit to IdeaCard

---

## Task 1: Fix Auth Callback Error Handling

**Files:**
- Modify: `src/app/auth/callback/route.ts`

- [ ] **Step 1: Add error handling to callback**

Replace the entire file with:

```typescript
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_code`)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return NextResponse.redirect(`${origin}/auth/login?error=auth_failed`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add src/app/auth/callback/route.ts
git commit -m "fix: add error handling to auth callback"
```

---

## Task 2: Fix Sidebar — Remove Broken Settings Link + Logout Error Handling

**Files:**
- Modify: `src/components/layout/IconRailSidebar.tsx`

- [ ] **Step 1: Remove Settings nav item**

In the `settingsNav` array, remove the entry with `href: '/dashboard/settings'` (the one with `Settings` icon and `roles: ['admin']`). Keep only Marca (`/dashboard/brand`) and Usuários (`/dashboard/users`).

- [ ] **Step 2: Add error handling to logout**

The current `handleLogout` does `await supabase.auth.signOut()` then `router.push('/auth/login')` with no error handling. Wrap in try/catch:

```typescript
const handleLogout = async () => {
  try {
    await supabase.auth.signOut()
    router.push('/auth/login')
  } catch {
    toast.error('Erro ao sair. Tente novamente.')
  }
}
```

Add `import { toast } from 'sonner'` at the top of the file (check if already imported first).

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add src/components/layout/IconRailSidebar.tsx
git commit -m "fix: remove broken Settings link, add logout error handling"
```

---

## Task 3: Add catch Block to Brand Context Editor

**Files:**
- Modify: `src/components/brand/BrandContextEditor.tsx`

**Context:** The file already imports `toast` from `sonner` and already has `try/finally` with `toast.success`. It just lacks a `catch` block.

- [ ] **Step 1: Add catch before finally**

In the existing `handleSave` function (line 47-57), add a `catch` block between `try` and `finally`:

```typescript
async function handleSave() {
  setSaving(true)
  try {
    await updateBrandContext(data)
    setSaved(true)
    toast.success('Marca atualizada')
    setTimeout(() => setSaved(false), 3000)
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Erro ao salvar. Tente novamente.')
  } finally {
    setSaving(false)
  }
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`

- [ ] **Step 3: Commit**

```bash
git add src/components/brand/BrandContextEditor.tsx
git commit -m "fix: add error handling to brand context save"
```

---

## Task 4: Add Empty-Form Validation to Goals

**Files:**
- Modify: `src/components/goals/GoalsClient.tsx`

**Context:** The file already has `handleSubmit` (not `handleSave`) with full try/catch/finally, already imports `toast`, and uses `setShowForm(false)` on success. The `month` field is appended with `+ '-01'`. Only missing: validation that at least one metric is filled.

- [ ] **Step 1: Add validation at the top of handleSubmit**

Add these lines right after `e.preventDefault()` and before `setSaving(true)`:

```typescript
if (!form.followers_target && !form.reach_target && !form.engagement_rate_target && !form.post_frequency) {
  toast.error('Defina pelo menos uma meta.')
  return
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`

- [ ] **Step 3: Commit**

```bash
git add src/components/goals/GoalsClient.tsx
git commit -m "fix: add validation — require at least one goal metric"
```

---

## Task 5: Add catch Block to PostPerformanceForm

**Files:**
- Modify: `src/components/content/PostPerformanceForm.tsx`

**Context:** Already imports `toast`, already has `try/finally` with `toast.success`, and has complex logic inside `try` that calculates engagement_rate from form data fields. Just needs a `catch` block. Do NOT simplify the existing try body.

- [ ] **Step 1: Add catch before finally**

In the existing `handleSave` function (line 49-76), add a `catch` block between the `try` and `finally`:

```typescript
} catch (err) {
  toast.error(err instanceof Error ? err.message : 'Erro ao salvar métricas.')
} finally {
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`

- [ ] **Step 3: Commit**

```bash
git add src/components/content/PostPerformanceForm.tsx
git commit -m "fix: add error handling to performance form"
```

---

## Task 6: Add catch Blocks to GeneratedIdeaCard

**Files:**
- Modify: `src/components/content/GeneratedIdeaCard.tsx`

**Context:** Already imports `toast`. `handleApprove` (line 50-58) has `try/finally` calling `promoteGeneratedIdeaToPost(idea.id)` — which internally handles approval status. `handleReject` (line 61-64) has NO try/catch at all.

- [ ] **Step 1: Add catch to handleApprove**

Add `catch` between `try` and `finally`:

```typescript
async function handleApprove() {
  if (!canEdit) return
  setPromoting(true)
  try {
    await promoteGeneratedIdeaToPost(idea.id)
    toast.success('Ideia aprovada e promovida ao calendário')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Erro ao aprovar ideia.')
  } finally {
    setPromoting(false)
  }
}
```

- [ ] **Step 2: Add try/catch to handleReject**

```typescript
async function handleReject(reasons: string[], notes: string) {
  try {
    await updateIdeaApproval(idea.id, 'rejected', reasons, notes)
    setShowFeedback(false)
    toast.success('Ideia reprovada')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Erro ao rejeitar ideia.')
  }
}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit`

- [ ] **Step 4: Commit**

```bash
git add src/components/content/GeneratedIdeaCard.tsx
git commit -m "fix: add error handling to content approval/rejection"
```

---

## Task 7: Add Delete Idea

**Files:**
- Modify: `src/app/actions/ideas.ts` — add `deleteIdea()` action
- Modify: `src/components/ideas/IdeaCard.tsx` — add delete button

**Context:** IdeaCard already has full try/catch + toast on all existing handlers. Already imports `toast`. Needs `Trash2` icon and a delete button.

- [ ] **Step 1: Add deleteIdea server action**

In `src/app/actions/ideas.ts`, add at the end of the file:

```typescript
export async function deleteIdea(ideaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('ideas').delete().eq('id', ideaId)
  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'deleted idea',
    entity_type: 'ideas',
    entity_id: ideaId,
  })

  revalidatePath('/dashboard/ideas')
}
```

- [ ] **Step 2: Add delete button to IdeaCard**

Import `deleteIdea` from `@/app/actions/ideas` and `Trash2` from `lucide-react`.

Add delete handler:

```typescript
async function handleDelete() {
  if (!confirm('Excluir esta ideia permanentemente?')) return
  try {
    await deleteIdea(idea.id)
    toast.success('Ideia excluída.')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Erro ao excluir.')
  }
}
```

Add button in the expanded actions area, next to the status advancement button (only when `canEdit`):

```tsx
{canEdit && (
  <Button variant="ghost" size="sm" onClick={handleDelete} className="text-red-500 hover:text-red-600 hover:bg-red-500/10">
    <Trash2 className="h-4 w-4 mr-1" /> Excluir
  </Button>
)}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit`

- [ ] **Step 4: Commit**

```bash
git add src/app/actions/ideas.ts src/components/ideas/IdeaCard.tsx
git commit -m "feat: add delete idea functionality"
```

---

## Task 8: Add Edit Post Modal to Calendar

**Files:**
- Modify: `src/app/actions/posts.ts` — add `updatePost()` action
- Create: `src/components/calendar/EditPostModal.tsx`
- Modify: `src/components/calendar/PostCard.tsx` — add edit button, accept `users` prop
- Modify: `src/components/calendar/CalendarView.tsx` — pass `users` to PostCard

- [ ] **Step 1: Add updatePost server action**

In `src/app/actions/posts.ts`, add import for `PostStatus` and `SyncSource` from `@/types/database` (if not already), then add:

```typescript
export async function updatePost(
  postId: string,
  data: {
    title?: string
    platforms?: string[]
    status?: PostStatus
    scheduled_at?: string | null
    assigned_to?: string | null
    creative_url?: string | null
  }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('posts').update({
    ...data,
    sync_source: 'dashboard' as SyncSource,
  }).eq('id', postId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'updated post',
    entity_type: 'posts',
    entity_id: postId,
  })

  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard')
}
```

- [ ] **Step 2: Create EditPostModal**

Create `src/components/calendar/EditPostModal.tsx`. This is similar to `CreatePostModal.tsx` but pre-fills fields from an existing post and calls `updatePost()`.

Props: `post: PostRow`, `users: Pick<UserRow, 'id' | 'name'>[]`, `open: boolean`, `onOpenChange: (open: boolean) => void`

Pre-fill form state from `post`. On submit call `updatePost(post.id, { ... })`. Show `toast.success` on success, `toast.error` on failure. The form has: title (required), platforms (multi-select checkboxes), status (select), scheduled_at (datetime-local), assigned_to (select from users), creative_url (input).

Use the same PLATFORMS array and shadcn components as CreatePostModal.

- [ ] **Step 3: Update PostCard to accept users prop and show edit button**

Update `PostCardProps` interface:

```typescript
interface PostCardProps {
  post: PostRow
  users: Pick<UserRow, 'id' | 'name'>[]
  canEdit: boolean
}
```

Add state for edit modal:

```typescript
const [editing, setEditing] = useState(false)
```

Import `Pencil` from `lucide-react` and `EditPostModal`. Add edit button in the expanded actions area (next to delete):

```tsx
{canEdit && (
  <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
    <Pencil className="h-4 w-4 mr-1" /> Editar
  </Button>
)}
```

Render the modal after the card:

```tsx
{editing && (
  <EditPostModal post={post} users={users} open={editing} onOpenChange={setEditing} />
)}
```

- [ ] **Step 4: Pass users from CalendarView to PostCard**

In `CalendarView.tsx`, update PostCard usage (line 194):

```tsx
<PostCard key={post.id} post={post} users={users} canEdit={canEdit} />
```

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit && npx next build`
Expected: 0 errors

- [ ] **Step 6: Commit**

```bash
git add src/app/actions/posts.ts src/components/calendar/EditPostModal.tsx src/components/calendar/PostCard.tsx src/components/calendar/CalendarView.tsx
git commit -m "feat: add edit post functionality to calendar"
```

---

## Task 9: Add Edit Reference Modal + Error Handling

**Files:**
- Create: `src/components/references/EditReferenceModal.tsx`
- Modify: `src/components/references/ReferencesClient.tsx`

**Context:** `updateReference(id, data)` already exists in `src/app/actions/inspiration-references.ts` with signature `(id: string, data: { description?: string; url?: string; tags?: string[]; pillar?: string })`. The data fields are `string` (not `string | null`), so pass `undefined` instead of `null` for empty optional fields. `ReferencesClient` already imports `toast`, but `handleToggle` and `handleDelete` lack try/catch.

- [ ] **Step 1: Create EditReferenceModal**

Create `src/components/references/EditReferenceModal.tsx`. Props: `reference: InspirationReferenceRow`, `open: boolean`, `onOpenChange: (open: boolean) => void`.

Pre-fill form from reference. On submit call `updateReference(reference.id, { description, url: form.url || undefined, tags, pillar: form.pillar || undefined })`. Use same TAG_OPTIONS and PILLAR_OPTIONS from CreateReferenceModal. Show toast on success/error.

- [ ] **Step 2: Add edit button + catch blocks to ReferencesClient**

Import `EditReferenceModal`, `Pencil` from `lucide-react`.

Add state:

```typescript
const [editingRef, setEditingRef] = useState<InspirationReferenceRow | null>(null)
```

Wrap existing `handleToggle` and `handleDelete` in try/catch (they currently have no error handling):

```typescript
async function handleToggle(id: string, active: boolean) {
  setToggling(id)
  try {
    await toggleReference(id, !active)
    toast.success(active ? 'Referência desativada' : 'Referência ativada')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Erro ao alterar status.')
  } finally {
    setToggling(null)
  }
}

async function handleDelete(id: string) {
  if (!confirm('Tem certeza que deseja excluir esta referência?')) return
  setDeleting(id)
  try {
    await deleteReference(id)
    toast.success('Referência excluída')
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Erro ao excluir.')
  } finally {
    setDeleting(null)
  }
}
```

Add Pencil button in each reference card's actions area:

```tsx
<Button variant="ghost" size="icon" onClick={() => setEditingRef(ref)} aria-label="Editar referência">
  <Pencil className="h-4 w-4" />
</Button>
```

Render the modal at the bottom of the component:

```tsx
{editingRef && (
  <EditReferenceModal
    reference={editingRef}
    open={!!editingRef}
    onOpenChange={(open) => { if (!open) setEditingRef(null) }}
  />
)}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npx next build`

- [ ] **Step 4: Commit**

```bash
git add src/components/references/EditReferenceModal.tsx src/components/references/ReferencesClient.tsx
git commit -m "feat: add edit reference modal + error handling"
```

---

## Task 10: Final Build Verification + Manual Test Checklist

- [ ] **Step 1: Full build**

```bash
npx tsc --noEmit && npx next build
```

Expected: 0 errors, successful build.

- [ ] **Step 2: Manual verification checklist**

Start dev server (`npm run dev`) and test in browser:

| # | Page | Test | Expected |
|---|------|------|----------|
| 1 | Login | Bad auth code in URL | Redirects to `/auth/login?error=auth_failed` |
| 2 | Sidebar | Check nav items | Settings link should NOT appear |
| 3 | Sidebar | Click logout | Redirects to login; error toast if fails |
| 4 | Brand | Click Salvar | Success toast; if network error → error toast |
| 5 | Goals | Submit with all empty metrics | "Defina pelo menos uma meta" error toast |
| 6 | Goals | Submit with 1+ metrics | Success toast |
| 7 | Content | Approve generated idea | Success toast, idea promoted to calendar |
| 8 | Content | Reject generated idea | Feedback modal → success toast |
| 9 | Content | Save performance metrics | Success toast; error toast on failure |
| 10 | Ideas | Click Excluir on idea | Confirm dialog → deletes → toast |
| 11 | Calendar | Click Editar on post | Modal opens with pre-filled data |
| 12 | Calendar | Edit and save post | Success toast, data updated |
| 13 | Calendar | Delete post | Confirm → deletes → toast |
| 14 | References | Click edit (pencil) icon | Modal opens with pre-filled data |
| 15 | References | Edit and save reference | Success toast |
| 16 | References | Toggle active/inactive | Toast feedback |
| 17 | References | Delete reference | Confirm → toast |

- [ ] **Step 3: Commit (if any fixes needed during manual testing)**

```bash
git add -A
git commit -m "fix: address issues found during manual testing"
```
