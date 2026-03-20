# Dashboard UI/UX Overhaul — Design Spec

## Goal

Transform the existing dashboard from a functional internal tool into a polished, sellable SaaS product. Migrate all 28 existing files (10 pages + 18 components) to shadcn/ui + dark mode with a Warm Dark theme, add a new Overview page, and implement professional state management (skeleton loading, empty states, error states, toasts).

## Architecture

### Tech Stack Changes

| Layer | Current | Target |
|-------|---------|--------|
| Components | Custom Tailwind classes | shadcn/ui (Radix UI + Tailwind) |
| Theme | Hardcoded light mode | CSS variables via shadcn theme system |
| Color scale | gray-* | stone-* (warm dark) |
| Accent | blue-600 | #C97B4B (Modify brand) |
| Charts | recharts (raw) | recharts re-themed with dark mode colors (keep direct usage) |
| Toasts | None | sonner (shadcn integration) |
| Icons | lucide-react | lucide-react (unchanged) |
| Fonts | Geist Sans/Mono | Geist Sans/Mono (unchanged) |

### Color System

All colors defined as CSS variables in `globals.css` via shadcn's convention. Dark mode only (no light mode toggle for v1).

```
Background:      #0f0d0b (stone-950 equivalent)
Card:             #1c1917 (stone-900)
Card hover:       #292524 (stone-800)
Border:           #292524 (stone-800)
Border subtle:    #1c1917 (stone-900)
Muted text:       #a8a29e (stone-400, min 5.2:1 contrast on card bg)
Secondary text:   #d6d3d1 (stone-300)
Primary text:     #fafaf9 (stone-50)

Accent:           #C97B4B (Modify brand)
Accent hover:     #B56A3A
Accent muted:     #C97B4B33 (20% opacity)

Success:          #22c55e (green-500)
Warning:          #eab308 (yellow-500)
Destructive:      #ef4444 (red-500)
Info:             #3b82f6 (blue-500)

Chart palette:    [#C97B4B, #22c55e, #3b82f6, #8b5cf6, #eab308, #ec4899]
```

### Tailwind v4 + shadcn/ui Setup

This project uses **Tailwind CSS v4** with `@import "tailwindcss"` and `@theme inline` syntax. shadcn/ui v2.1+ supports Tailwind v4. Initialize with:

```bash
npx shadcn@latest init
```

The CLI detects Tailwind v4 automatically and:
- Uses `@theme` directive in `globals.css` instead of `@layer base`
- Generates CSS variables compatible with the v4 syntax
- Sets up `components.json` with the v4 path

CSS variables go inside `@theme inline` block in `globals.css`, not in `:root` selectors.

### shadcn/ui Components to Install

Core set needed across all pages:

| Component | Used For |
|-----------|----------|
| Button | All CTAs, actions, navigation |
| Card | KPI cards, idea cards, goal cards, campaign cards, reference cards |
| Dialog | Create post, create idea, create reference, feedback, confirmation |
| Input | All form text inputs |
| Textarea | Description fields, notes, strategic context |
| Select | Filters, dropdowns (status, platform, assignee, role) |
| Badge | Status badges, format badges, channel badges, pillar badges |
| Tabs | Channel tabs, filter tabs, view toggles |
| Table | Users table, audit log |
| Tooltip | Icon-only buttons, truncated text |
| Skeleton | Loading states for every data-dependent component |
| Toast (sonner) | Action feedback (saved, deleted, error) |
| Alert Dialog | Destructive confirmations (delete post, reject idea) |
| Dropdown Menu | Overflow actions, context menus |
| Avatar | User initials in sidebar, activity feed, user table |
| Progress | Pipeline status bars, goal progress, onboarding checklist |
| Separator | Section dividers |
| Scroll Area | Modal content, sidebar overflow |
| Toggle Group | Month/week view, channel filter |
| Collapsible | Expandable card sections (ideas, campaigns, goals) |
| Chart | Recharts wrapper with theme integration |

### Sidebar — Icon Rail

Replace current fixed 240px sidebar with collapsible icon rail:

- **Collapsed (default):** 56px wide, icons only, centered vertically
- **Expanded (hover):** 220px wide, icons + labels, smooth transition (200ms ease)
- **Logo:** "M" in #C97B4B rounded square, always visible
- **Active indicator:** Left border accent bar (3px #C97B4B) + background stone-800
- **Bottom section:** Brand, Settings (admin only), user avatar + logout
- **Mobile:** Full overlay sidebar triggered by hamburger menu
- **Transition:** `transition-all duration-200 ease-in-out`

Navigation items (intentionally reordered from current sidebar to group content-focused items above and settings below):

1. Overview (LayoutDashboard icon) — NEW
2. Calendário (Calendar icon)
3. Ideias (Lightbulb icon)
4. Metas (Target icon)
5. Conteúdo (Sparkles icon)
6. Ads (BarChart2 icon) — keeping existing icon
7. Referências (Bookmark icon)
— separator —
8. Marca (Palette icon) — keeping existing icon
9. Configurações (Settings icon) — admin only
10. Usuários (Users icon) — admin only

### Dashboard Layout

```
<div class="flex min-h-screen bg-background">
  <IconRailSidebar />              <!-- 56px collapsed, 220px on hover -->
  <main class="flex-1 ml-14 p-6">  <!-- ml-14 = 56px offset -->
    {children}
  </main>
</div>
```

## New Page: Overview (/dashboard)

Layout: `grid grid-cols-1 lg:grid-cols-5 gap-6` — Main column `lg:col-span-3` + Right sidebar `lg:col-span-2`. Stacks vertically on mobile.

### Main Column (top to bottom)

**1. Onboarding Checklist** (conditional — shown until 100% complete)
- Gradient card with stone-800 → stone-900 background, subtle accent border
- Progress bar with step count: "3 de 5 passos completos"
- Checklist items:
  - Configurar marca (links to /dashboard/brand)
  - Conectar Instagram (future)
  - Definir metas do mês (links to /dashboard/goals)
  - Executar primeiro pipeline (links to /dashboard/content)
  - Criar primeiro post (links to /dashboard/calendar)
- Dismissible after all complete, state persisted in localStorage under key `modify-onboarding-{userId}`. Device-specific by design — a new device triggers the checklist again, which is acceptable for onboarding

**2. KPI Cards** (4 cards in a row)
- Posts este mês (count + % vs last month)
- Engagement Rate médio (% + delta)
- Alcance total (number + delta)
- Ideias pendentes (count, accent color if > 0)
- Each card: stone-900 bg, stone-800 border, 12px rounded
- Delta: green-500 for positive, red-500 for negative
- Data source: aggregate from `posts`, `post_performance`, `generated_ideas` tables

**3. Engagement Chart (30 days)**
- Recharts AreaChart with gradient fill (#C97B4B → transparent)
- X-axis: dates, Y-axis: engagement rate %
- Tooltip with date + value
- Card wrapper with title "Engagement — Últimos 30 dias"
- Empty state if no performance data: "Publique posts e adicione métricas para ver o gráfico"
- Data source: `post_performance` table ordered by published_at

**4. Pipeline Status**
- Horizontal layout with 3 progress bars side by side
- Geradas (accent) → Aprovadas (green) → Publicadas (blue)
- Numbers + percentage labels
- Card wrapper with title "Pipeline do Ciclo"
- Data source: current `content_cycles` + `generated_ideas` counts
- Empty state if no active cycle: "Nenhum ciclo ativo. Execute o pipeline para gerar conteúdo."

### Right Sidebar (top to bottom)

**5. Ações Rápidas**
- Primary button: "+ Criar post" (accent background)
- Secondary buttons: "Revisar conteúdo (N)" (stone-800 bg), "Ver relatório" (stone-800 bg)
- Badge count on "Revisar" from pending ideas count

**6. Progresso das Metas**
- Circular progress indicators (SVG rings)
- Colors: green (>60%), yellow (30-60%), red (<30%)
- 2-3 key metrics from current month's goals
- Link to /dashboard/goals
- Data source: `monthly_goals` current month + `post_performance` aggregates
- Empty state: "Defina as metas do mês para acompanhar o progresso"

**7. Próximos Posts**
- List of next 5 scheduled posts
- Each: thumbnail placeholder (stone-800 square), title, date/time
- Link to /dashboard/calendar
- Data source: `posts` where status='approved' AND scheduled_at > now() ORDER BY scheduled_at ASC LIMIT 5
- Empty state: "Nenhum post agendado. Crie um no calendário."

**8. Atividade Recente**
- Vertical timeline with colored dots
- Green: approvals, Accent: pipeline events, Blue: ads events, Red: rejections
- Format: "[User/System] [action] · [relative time]"
- Data source: `audit_log` table, last 10 entries
- Note: `audit_log` RLS currently restricts to admin. Add new policy: `"authenticated read" FOR SELECT TO authenticated USING (true)` to allow all users to see activity. This is a necessary schema change.
- Empty state: "Nenhuma atividade ainda."

### Overview Server Action

New file `src/app/actions/overview.ts`:

```typescript
export async function getOverviewData() {
  // Use Promise.allSettled so individual blocks can show error states independently
  const results = await Promise.allSettled([
    getKpis(),           // aggregate posts + performance this month vs last (show "N/A" if no previous month data)
    getPipelineStatus(), // current cycle idea counts by status
    getChartData(),      // post_performance last 30 days
    getUpcomingPosts(),  // approved posts with future scheduled_at, limit 5
    getGoals(),          // current month goals + progress
    getRecentActivity(), // audit_log last 10 (requires updated RLS)
    getOnboardingState() // check completeness of each step
  ])
  // Each block handles its own fulfilled/rejected state
  return parseSettledResults(results)
}
```

## Migration: Existing Pages

Each existing page gets:
1. shadcn/ui components replacing custom Tailwind equivalents
2. Dark mode colors via CSS variables (not hardcoded classes)
3. Skeleton loading states
4. Empty states with illustration/icon + description + CTA
5. Error boundaries with retry
6. Toast notifications for mutations (create, update, delete, approve, reject)
7. Destructive confirmation dialogs (delete, reject)

### Migration Map (33 files)

**Layout (2 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/app/dashboard/layout.tsx` | 36 | Replace bg-gray-50 with bg-background, ml-60 with ml-14, integrate new IconRailSidebar |
| `src/components/layout/Sidebar.tsx` | 79 | Full rewrite → IconRailSidebar with hover expand, Tooltip for collapsed labels, Avatar for user |

**Calendar (3 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/app/dashboard/calendar/page.tsx` | 36 | Dark text classes |
| `src/components/calendar/CalendarView.tsx` | 207 | Button, Select, ToggleGroup for view/filters, Skeleton for grid, dark grid cells |
| `src/components/calendar/PostCard.tsx` | 126 | Card, Badge for status/platform, dark backgrounds |
| `src/components/calendar/CreatePostModal.tsx` | 172 | Dialog, Input, Select, Button, Textarea replacements |

**Ideas (3 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/app/dashboard/ideas/page.tsx` | 40 | Minimal |
| `src/components/ideas/IdeasClient.tsx` | 100 | Button, Select filters, Skeleton list, empty state |
| `src/components/ideas/IdeaCard.tsx` | 202 | Card, Badge, Collapsible, Button, AlertDialog for delete |
| `src/components/ideas/CreateIdeaModal.tsx` | 166 | Dialog, Input, Select, Textarea, Button |

**Goals (2 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/components/goals/GoalsClient.tsx` | 178 | Card, Input, Textarea, Button, Skeleton, empty state |
| `src/components/goals/GoalCard.tsx` | 86 | Card, Badge, Collapsible, Progress bars |

**Content (7 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/components/content/ContentReviewClient.tsx` | 102 | Badge, Tabs (replace ChannelTabs), Select, Skeleton, empty state |
| `src/components/content/GeneratedIdeaCard.tsx` | 209 | Card, Badge, Collapsible, Button, AlertDialog for reject |
| `src/components/content/ContentDayGroup.tsx` | 85 | Dark text, Separator |
| `src/components/content/ChannelTabs.tsx` | 32 | Replace with shadcn Tabs or ToggleGroup |
| `src/components/content/ImageVariationGrid.tsx` | 79 | Dark backgrounds, Button for approve/reject |
| `src/components/content/FeedbackModal.tsx` | 115 | Dialog, Textarea, Button, Toggle for feedback pills |
| `src/components/content/PostPerformanceForm.tsx` | 148 | Collapsible, Input, Textarea, Button, dark backgrounds |
| `src/components/content/InstagramLinkInput.tsx` | 57 | Input, Button, dark backgrounds |

**Ads (2 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/app/dashboard/ads/page.tsx` | 90 | Card for summary cards, dark text, Skeleton |
| `src/components/ads/CampaignRow.tsx` | 135 | Card, Badge, Collapsible, dark backgrounds, alert colors |
| `src/components/ads/CampaignChart.tsx` | 45 | shadcn Chart wrapper, dark theme colors, accent palette |

**Brand (1 file):**

| File | Lines | Changes |
|------|-------|---------|
| `src/components/brand/BrandContextEditor.tsx` | 104 | Card, Input, Textarea, Button, Skeleton, toast on save |

**References (2 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/components/references/ReferencesClient.tsx` | 164 | Card, Badge, Button, ToggleGroup for type filter, Skeleton, toast |
| `src/components/references/CreateReferenceModal.tsx` | 162 | Dialog, Input, Textarea, Select, Toggle for tags, Button |

**Users (2 files):**

| File | Lines | Changes |
|------|-------|---------|
| `src/app/dashboard/users/page.tsx` | 97 | Table (shadcn), dark backgrounds, Skeleton |
| `src/components/users/UserRow.tsx` | 150 | Avatar, Badge, Select, Input, Button, dark backgrounds |

## State Patterns

### Skeleton Loading

Every page/component that fetches data shows skeleton shimmer matching the shape of the real content:

```tsx
// Example: KPI card skeleton
<Card>
  <Skeleton className="h-3 w-16 mb-2" />  {/* label */}
  <Skeleton className="h-7 w-20 mb-1" />  {/* number */}
  <Skeleton className="h-3 w-12" />        {/* delta */}
</Card>
```

Implementation: shadcn `<Skeleton />` component with `animate-pulse` and stone-800 background.

### Empty States

Every list/grid has a meaningful empty state:

```tsx
<div className="flex flex-col items-center justify-center py-16 text-center">
  <Icon className="h-10 w-10 text-muted-foreground mb-3" />
  <h3 className="text-sm font-medium text-foreground mb-1">Nenhum post agendado</h3>
  <p className="text-xs text-muted-foreground mb-4">Crie um post no calendário para começar</p>
  <Button variant="outline" size="sm" asChild>
    <Link href="/dashboard/calendar">Ir para calendário</Link>
  </Button>
</div>
```

Icons per empty state (from lucide-react):
- Calendar: CalendarX2
- Ideas: Lightbulb
- Goals: Target
- Content: Sparkles
- Ads: BarChart3
- References: BookmarkX
- Users: Users
- Overview charts: TrendingUp

### Error States

```tsx
<div className="flex flex-col items-center justify-center py-16 text-center">
  <AlertCircle className="h-10 w-10 text-destructive mb-3" />
  <h3 className="text-sm font-medium text-foreground mb-1">Erro ao carregar dados</h3>
  <p className="text-xs text-muted-foreground mb-4">{error.message}</p>
  <Button variant="outline" size="sm" onClick={retry}>Tentar novamente</Button>
</div>
```

### Toast Notifications

Using sonner via shadcn. Trigger on every mutation:

| Action | Toast |
|--------|-------|
| Create post | "Post criado" (success) |
| Update post | "Post atualizado" (success) |
| Delete post | "Post excluído" (success) |
| Approve idea | "Ideia aprovada" (success) |
| Reject idea | "Ideia rejeitada" (default) |
| Save brand | "Marca atualizada" (success) |
| Save goals | "Metas salvas" (success) |
| Create reference | "Referência adicionada" (success) |
| Error | "Erro: {message}" (error) |

### Destructive Confirmation

AlertDialog before any delete/reject action:

```tsx
<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="destructive" size="sm">Excluir</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
      <AlertDialogDescription>
        Esta ação não pode ser desfeita. O post será excluído permanentemente.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancelar</AlertDialogCancel>
      <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

## New Files

| File | Purpose |
|------|---------|
| `src/app/dashboard/page.tsx` | Overview page (replace redirect) |
| `src/app/actions/overview.ts` | Server action for overview data |
| `src/components/overview/OverviewClient.tsx` | Overview client component |
| `src/components/overview/KpiCards.tsx` | KPI card row |
| `src/components/overview/EngagementChart.tsx` | 30-day engagement area chart |
| `src/components/overview/PipelineStatus.tsx` | Pipeline progress bars |
| `src/components/overview/QuickActions.tsx` | Action buttons |
| `src/components/overview/GoalsProgress.tsx` | Circular progress rings |
| `src/components/overview/UpcomingPosts.tsx` | Upcoming posts list |
| `src/components/overview/RecentActivity.tsx` | Activity timeline |
| `src/components/overview/OnboardingChecklist.tsx` | Setup checklist |
| `src/components/layout/IconRailSidebar.tsx` | New sidebar component |
| `src/components/ui/*.tsx` | shadcn/ui components (~22 files, auto-generated by CLI) |
| `src/lib/utils.ts` | cn() utility for shadcn |
| `src/app/globals.css` | Updated with shadcn CSS variables via @theme directive |
| `components.json` | shadcn configuration (Tailwind v4 mode) |
| `src/app/dashboard/error.tsx` | Shared error boundary for all dashboard routes |
| `src/app/dashboard/loading.tsx` | Shared loading skeleton for all dashboard routes |

## Constraints

- **Dark mode only** — no light/dark toggle for v1. CSS variables set once.
- **No new API routes** — all data via server actions (existing pattern).
- **No new dependencies** besides shadcn/ui and its peers (tailwind-merge, clsx, class-variance-authority, sonner). Toaster provider (`<Toaster />` from sonner) placed in `src/app/dashboard/layout.tsx`.
- **Portuguese** — all user-facing text in Brazilian Portuguese.
- **Preserve all existing functionality** — this is a UI migration, not a feature change. Every action, filter, and interaction must work exactly as before.
- **Responsive** — all pages must work on mobile (min 320px). Sidebar becomes overlay on mobile.
- **Accessibility** — shadcn/ui provides keyboard nav, ARIA, and focus management by default. Minimum text contrast: 4.5:1 (WCAG AA). Muted text uses stone-400 (#a8a29e) on card backgrounds, not stone-500.
- **No breaking changes to server actions** — the data layer stays unchanged. Only the presentation layer changes.

## Out of Scope

- Light mode toggle
- i18n (beyond hardcoded Portuguese)
- Settings page
- PWA / offline support
- Real-time updates (already exists via Supabase Realtime, unchanged)
- Animation/transitions beyond skeleton shimmer and sidebar hover (Framer Motion deferred)
