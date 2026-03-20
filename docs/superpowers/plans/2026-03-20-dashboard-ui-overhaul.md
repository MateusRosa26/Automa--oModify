# Dashboard UI/UX Overhaul — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the dashboard to shadcn/ui + dark mode (Warm Dark theme) with a new Overview page and professional state management.

**Architecture:** Install shadcn/ui with Tailwind v4, set up CSS variables for the Warm Dark color system, rewrite the sidebar as an icon rail, create the Overview page with 8 data blocks, then migrate all existing pages to use shadcn components + dark theme. Each task produces a buildable, committable unit.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS v4, shadcn/ui (Radix UI), recharts, sonner, lucide-react

**Spec:** `docs/superpowers/specs/2026-03-20-dashboard-ui-overhaul-design.md`

---

## File Map

| File | Responsibility |
|------|----------------|
| `components.json` | shadcn/ui config (Tailwind v4 mode) |
| `src/lib/utils.ts` | `cn()` utility (tailwind-merge + clsx) |
| `src/app/globals.css` | CSS variables for Warm Dark theme |
| `src/components/ui/*.tsx` | shadcn/ui components (~22 files, auto-generated) |
| `src/components/layout/IconRailSidebar.tsx` | New icon rail sidebar |
| `src/app/dashboard/layout.tsx` | Updated layout with icon rail + Toaster |
| `src/app/dashboard/error.tsx` | Shared error boundary |
| `src/app/dashboard/loading.tsx` | Shared loading skeleton |
| `src/app/dashboard/page.tsx` | Overview page (replaces redirect) |
| `src/app/actions/overview.ts` | Server action for overview data |
| `src/components/overview/OverviewClient.tsx` | Overview client shell |
| `src/components/overview/KpiCards.tsx` | KPI card row |
| `src/components/overview/EngagementChart.tsx` | 30-day chart |
| `src/components/overview/PipelineStatus.tsx` | Pipeline progress bars |
| `src/components/overview/QuickActions.tsx` | Action buttons |
| `src/components/overview/GoalsProgress.tsx` | Circular progress rings |
| `src/components/overview/UpcomingPosts.tsx` | Upcoming posts list |
| `src/components/overview/RecentActivity.tsx` | Activity timeline |
| `src/components/overview/OnboardingChecklist.tsx` | Setup checklist |
| `supabase/migrations/008_audit_log_rls.sql` | Open audit_log RLS to all authenticated |
| All existing components in `src/components/` | Migrated to shadcn + dark mode |
| All existing pages in `src/app/dashboard/` | Dark mode text + skeleton loading |

---

## Task 1: Install shadcn/ui + Configure Theme

**Files:**
- Create: `components.json`
- Create: `src/lib/utils.ts`
- Modify: `src/app/globals.css`
- Modify: `package.json` (via npm install)

- [ ] **Step 1: Install shadcn/ui CLI and initialize**

```bash
npx shadcn@latest init
```

When prompted:
- Style: Default
- Base color: Stone
- CSS variables: Yes

This creates `components.json`, `src/lib/utils.ts`, and updates `globals.css`. The CLI auto-detects Tailwind v4.

- [ ] **Step 2: Override globals.css with Warm Dark theme**

After running `npx shadcn@latest init`, inspect the generated `globals.css`. The CLI generates CSS variables in whatever structure Tailwind v4 expects — do NOT restructure the file. Only override the **color values** to match the Modify Warm Dark palette.

Target hex values to map into whatever format shadcn generates:

| Variable | Hex | Purpose |
|----------|-----|---------|
| `--background` | `#0f0d0b` | Page background (stone-950) |
| `--foreground` | `#fafaf9` | Primary text (stone-50) |
| `--card` | `#1c1917` | Card backgrounds (stone-900) |
| `--card-foreground` | `#fafaf9` | Card text |
| `--popover` | `#1c1917` | Popover/dropdown bg |
| `--popover-foreground` | `#fafaf9` | Popover text |
| `--primary` | `#C97B4B` | Brand accent |
| `--primary-foreground` | `#fafaf9` | Text on accent |
| `--secondary` | `#1c1917` | Secondary backgrounds (stone-900) |
| `--secondary-foreground` | `#fafaf9` | Secondary text |
| `--muted` | `#292524` | Muted backgrounds (stone-800) |
| `--muted-foreground` | `#a8a29e` | Muted text (stone-400) |
| `--accent` | `#C97B4B` | Same as primary |
| `--accent-foreground` | `#fafaf9` | Text on accent |
| `--destructive` | `#ef4444` | Destructive actions |
| `--destructive-foreground` | `#fafaf9` | Text on destructive |
| `--border` | `#292524` | Border color (stone-800) |
| `--input` | `#292524` | Input borders (stone-800) |
| `--ring` | `#C97B4B` | Focus ring |
| `--radius` | `0.75rem` | Border radius |

Important: `--secondary` (#1c1917) and `--border` (#292524) MUST be different values. `--muted` (#292524) is the same as `--border` — this is intentional for hover states on cards.

Keep the font variables:
```
--font-sans: var(--font-geist-sans);
--font-mono: var(--font-geist-mono);
```

- [ ] **Step 3: Install core shadcn components**

```bash
npx shadcn@latest add button card dialog input textarea select badge tabs table tooltip skeleton sonner alert-dialog dropdown-menu avatar progress separator scroll-area toggle-group collapsible chart
```

- [ ] **Step 4: Verify build**

```bash
npm run build
```

Expected: Build succeeds. The app still renders with the old components but the new theme is active on `body` background.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: install shadcn/ui with Warm Dark theme for Tailwind v4"
```

---

## Task 2: Icon Rail Sidebar

**Files:**
- Create: `src/components/layout/IconRailSidebar.tsx`
- Modify: `src/app/dashboard/layout.tsx`

- [ ] **Step 1: Create IconRailSidebar component**

```tsx
// src/components/layout/IconRailSidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, CalendarDays, Lightbulb, Target, Sparkles,
  BarChart2, Bookmark, Palette, Settings, Users, LogOut
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/database'

const mainNavItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/calendar', label: 'Calendário', icon: CalendarDays },
  { href: '/dashboard/ideas', label: 'Ideias', icon: Lightbulb },
  { href: '/dashboard/goals', label: 'Metas', icon: Target },
  { href: '/dashboard/content', label: 'Conteúdo', icon: Sparkles },
  { href: '/dashboard/ads', label: 'Ads', icon: BarChart2 },
  { href: '/dashboard/references', label: 'Referências', icon: Bookmark },
]

const settingsNavItems = [
  { href: '/dashboard/brand', label: 'Marca', icon: Palette },
  { href: '/dashboard/settings', label: 'Configurações', icon: Settings, roles: ['admin'] as UserRole[] },
  { href: '/dashboard/users', label: 'Usuários', icon: Users, roles: ['admin'] as UserRole[] },
]

interface IconRailSidebarProps {
  userRole: UserRole
  userName: string
}

export function IconRailSidebar({ userRole, userName }: IconRailSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href)

  const visibleSettings = settingsNavItems.filter(
    item => !item.roles || item.roles.includes(userRole)
  )

  const initials = userName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <TooltipProvider delayDuration={0}>
      {/* Mobile overlay */}
      <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => {/* toggle mobile menu state */}} style={{ display: 'none' /* controlled by state */ }} />

      <aside className="group/sidebar fixed left-0 top-0 z-40 hidden h-screen w-14 flex-col border-r border-border bg-card transition-all duration-200 ease-in-out hover:w-56 md:flex">
        {/* Logo */}
        <div className="flex h-14 items-center gap-3 px-3.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
            M
          </div>
          <span className="truncate text-sm font-semibold text-foreground opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
            Modify
          </span>
        </div>

        {/* Main nav */}
        <nav className="flex-1 space-y-1 px-2 py-3">
          {mainNavItems.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact)
            return (
              <Tooltip key={href}>
                <TooltipTrigger asChild>
                  <Link
                    href={href}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                      active
                        ? 'bg-secondary text-foreground border-l-[3px] border-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                      {label}
                    </span>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" className="group-hover/sidebar:hidden">
                  {label}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </nav>

        <Separator className="mx-2" />

        {/* Settings nav */}
        <nav className="space-y-1 px-2 py-3">
          {visibleSettings.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Tooltip key={href}>
                <TooltipTrigger asChild>
                  <Link
                    href={href}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                      active
                        ? 'bg-secondary text-foreground border-l-[3px] border-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                      {label}
                    </span>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" className="group-hover/sidebar:hidden">
                  {label}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </nav>

        {/* User + logout */}
        <div className="border-t border-border p-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Avatar className="h-6 w-6 shrink-0">
                  <AvatarFallback className="bg-primary/20 text-primary text-[10px]">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                  Sair
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="group-hover/sidebar:hidden">
              Sair ({userName})
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  )
}
```

- [ ] **Step 2: Update dashboard layout**

Replace `src/app/dashboard/layout.tsx`:

```tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { IconRailSidebar } from '@/components/layout/IconRailSidebar'
import { Toaster } from 'sonner'
import type { UserRow } from '@/types/database'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = data as UserRow | null
  const role = profile?.role ?? 'operator'
  const name = profile?.name ?? user.email ?? 'Usuário'

  return (
    <div className="flex min-h-screen bg-background">
      <IconRailSidebar userRole={role} userName={name} />
      <main className="flex-1 p-6 md:ml-14">
        {children}
      </main>
      <Toaster
        theme="dark"
        toastOptions={{
          style: {
            background: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            color: 'hsl(var(--foreground))',
          },
        }}
      />
    </div>
  )
}
```

- [ ] **Step 3: Build check**

```bash
npm run build
```

Expected: Build succeeds. Dashboard now shows icon rail sidebar with dark background.

- [ ] **Step 4: Commit**

```bash
git add src/components/layout/IconRailSidebar.tsx src/app/dashboard/layout.tsx
git commit -m "feat: add icon rail sidebar with hover expand and Toaster"
```

---

## Task 3: Error Boundary + Loading Skeleton

**Files:**
- Create: `src/app/dashboard/error.tsx`
- Create: `src/app/dashboard/loading.tsx`

- [ ] **Step 1: Create error boundary**

```tsx
// src/app/dashboard/error.tsx
'use client'

import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <AlertCircle className="h-10 w-10 text-destructive mb-3" />
      <h3 className="text-sm font-medium text-foreground mb-1">Erro ao carregar página</h3>
      <p className="text-xs text-muted-foreground mb-4">{error.message}</p>
      <Button variant="outline" size="sm" onClick={reset}>
        Tentar novamente
      </Button>
    </div>
  )
}
```

- [ ] **Step 2: Create loading skeleton**

```tsx
// src/app/dashboard/loading.tsx
import { Skeleton } from '@/components/ui/skeleton'
import { Card } from '@/components/ui/card'

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="p-5">
            <Skeleton className="h-3 w-16 mb-3" />
            <Skeleton className="h-7 w-24 mb-2" />
            <Skeleton className="h-3 w-12" />
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <Skeleton className="h-4 w-32 mb-4" />
        <Skeleton className="h-48 w-full" />
      </Card>
    </div>
  )
}
```

- [ ] **Step 3: Build + commit**

```bash
npm run build
git add src/app/dashboard/error.tsx src/app/dashboard/loading.tsx
git commit -m "feat: add shared error boundary and loading skeleton"
```

---

## Task 4: Overview Page — Server Action + Data

**Files:**
- Create: `src/app/actions/overview.ts`
- Create: `supabase/migrations/008_audit_log_rls.sql`

- [ ] **Step 1: Create audit_log RLS migration**

```sql
-- 008_audit_log_rls.sql
-- Allow all authenticated users to read audit_log (previously admin-only)
-- Required for Overview page activity feed

DROP POLICY IF EXISTS "audit_log: admin read" ON public.audit_log;
CREATE POLICY "audit_log: authenticated read" ON public.audit_log
  FOR SELECT TO authenticated USING (true);
```

- [ ] **Step 2: Apply migration via Supabase Management API**

Apply via Supabase Management API (use credentials from `docs/PROMPT-V1-EXECUTION.md`):

```bash
curl -s -X POST "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_ID/database/query" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "DROP POLICY IF EXISTS \"audit_log: admin read\" ON public.audit_log; CREATE POLICY \"audit_log: authenticated read\" ON public.audit_log FOR SELECT TO authenticated USING (true);"}'
```

- [ ] **Step 3: Create overview server action**

```tsx
// src/app/actions/overview.ts
'use server'

import { createClient } from '@/lib/supabase/server'
import { startOfMonth, subMonths, format } from 'date-fns'

export interface OverviewData {
  kpis: {
    postsThisMonth: number
    postsDelta: number | null
    avgEngagement: number | null
    engagementDelta: number | null
    totalReach: number | null
    reachDelta: number | null
    pendingIdeas: number
  }
  pipelineStatus: {
    generated: number
    approved: number
    published: number
    total: number
  }
  chartData: Array<{ date: string; engagement_rate: number }>
  upcomingPosts: Array<{
    id: string
    title: string
    scheduled_at: string
    status: string
  }>
  goals: {
    month: string
    metrics: Array<{
      label: string
      current: number
      target: number
    }>
  } | null
  recentActivity: Array<{
    id: string
    action: string
    entity_type: string
    user_name: string | null
    created_at: string
  }>
  onboarding: {
    hasBrand: boolean
    hasGoals: boolean
    hasPosts: boolean
    hasCycle: boolean
  }
}

export async function getOverviewData(): Promise<OverviewData> {
  const supabase = await createClient()
  const now = new Date()
  const monthStart = startOfMonth(now)
  const prevMonthStart = startOfMonth(subMonths(now, 1))

  const results = await Promise.allSettled([
    // KPIs
    (async () => {
      const [
        { count: postsThisMonth },
        { count: postsLastMonth },
        { data: perfThisMonth },
        { data: perfLastMonth },
        { count: pendingIdeas },
      ] = await Promise.all([
        supabase.from('posts').select('*', { count: 'exact', head: true })
          .gte('created_at', monthStart.toISOString()),
        supabase.from('posts').select('*', { count: 'exact', head: true })
          .gte('created_at', prevMonthStart.toISOString())
          .lt('created_at', monthStart.toISOString()),
        supabase.from('post_performance').select('engagement_rate, reach')
          .gte('published_at', monthStart.toISOString()),
        supabase.from('post_performance').select('engagement_rate, reach')
          .gte('published_at', prevMonthStart.toISOString())
          .lt('published_at', monthStart.toISOString()),
        supabase.from('generated_ideas').select('*', { count: 'exact', head: true })
          .eq('approval_status', 'pending'),
      ])

      const avgEng = perfThisMonth?.length
        ? perfThisMonth.reduce((s, p) => s + (p.engagement_rate || 0), 0) / perfThisMonth.length
        : null
      const prevAvgEng = perfLastMonth?.length
        ? perfLastMonth.reduce((s, p) => s + (p.engagement_rate || 0), 0) / perfLastMonth.length
        : null
      const totalReach = perfThisMonth?.reduce((s, p) => s + (p.reach || 0), 0) ?? null
      const prevReach = perfLastMonth?.reduce((s, p) => s + (p.reach || 0), 0) ?? null

      return {
        postsThisMonth: postsThisMonth ?? 0,
        postsDelta: postsLastMonth ? ((postsThisMonth ?? 0) - postsLastMonth) / postsLastMonth * 100 : null,
        avgEngagement: avgEng ? Math.round(avgEng * 100) / 100 : null,
        engagementDelta: avgEng && prevAvgEng ? Math.round((avgEng - prevAvgEng) * 100) / 100 : null,
        totalReach,
        reachDelta: totalReach && prevReach ? Math.round((totalReach - prevReach) / prevReach * 100) : null,
        pendingIdeas: pendingIdeas ?? 0,
      }
    })(),

    // Pipeline
    (async () => {
      const { data: cycle } = await supabase.from('content_cycles')
        .select('id').order('created_at', { ascending: false }).limit(1).single()
      if (!cycle) return { generated: 0, approved: 0, published: 0, total: 0 }

      const { data: ideas } = await supabase.from('generated_ideas')
        .select('approval_status').eq('cycle_id', cycle.id)

      const generated = ideas?.length ?? 0
      const approved = ideas?.filter(i => i.approval_status === 'approved').length ?? 0
      const published = ideas?.filter(i => i.approval_status === 'promoted').length ?? 0
      return { generated, approved, published, total: generated }
    })(),

    // Chart data
    (async () => {
      const { data } = await supabase.from('post_performance')
        .select('published_at, engagement_rate')
        .gte('published_at', subMonths(now, 1).toISOString())
        .order('published_at', { ascending: true })
      return (data ?? []).map(d => ({
        date: format(new Date(d.published_at), 'dd/MM'),
        engagement_rate: d.engagement_rate ?? 0,
      }))
    })(),

    // Upcoming posts
    (async () => {
      const { data } = await supabase.from('posts')
        .select('id, title, scheduled_at, status')
        .eq('status', 'approved')
        .gt('scheduled_at', now.toISOString())
        .order('scheduled_at', { ascending: true })
        .limit(5)
      return data ?? []
    })(),

    // Goals
    (async () => {
      const monthStr = format(now, 'yyyy-MM')
      const { data: goal } = await supabase.from('monthly_goals')
        .select('*').eq('month', monthStr).single()
      if (!goal) return null

      const { data: perf } = await supabase.from('post_performance')
        .select('engagement_rate, reach')
        .gte('published_at', monthStart.toISOString())

      const avgEng = perf?.length
        ? perf.reduce((s, p) => s + (p.engagement_rate || 0), 0) / perf.length
        : 0
      const totalReach = perf?.reduce((s, p) => s + (p.reach || 0), 0) ?? 0

      const metrics = []
      if (goal.target_engagement_rate)
        metrics.push({ label: 'Engagement', current: Math.round(avgEng * 100) / 100, target: goal.target_engagement_rate })
      if (goal.target_reach)
        metrics.push({ label: 'Alcance', current: totalReach, target: goal.target_reach })
      if (goal.target_post_frequency) {
        const { count } = await supabase.from('posts').select('*', { count: 'exact', head: true })
          .gte('created_at', monthStart.toISOString())
        metrics.push({ label: 'Posts', current: count ?? 0, target: goal.target_post_frequency })
      }
      return { month: monthStr, metrics }
    })(),

    // Recent activity (join with users to get name)
    (async () => {
      const { data } = await supabase.from('audit_log')
        .select('id, action, entity_type, created_at, user_id')
        .order('created_at', { ascending: false })
        .limit(10)
      if (!data || data.length === 0) return []
      // Get unique user IDs and fetch names
      const userIds = [...new Set(data.map(a => a.user_id).filter(Boolean))]
      const { data: users } = userIds.length > 0
        ? await supabase.from('users').select('id, name').in('id', userIds)
        : { data: [] }
      const userMap = new Map((users ?? []).map(u => [u.id, u.name]))
      return data.map(a => ({ ...a, user_name: a.user_id ? userMap.get(a.user_id) ?? null : null }))
    })(),

    // Onboarding
    (async () => {
      const [{ count: brandCount }, { count: goalCount }, { count: postCount }, { count: cycleCount }] = await Promise.all([
        supabase.from('brand_context').select('*', { count: 'exact', head: true }),
        supabase.from('monthly_goals').select('*', { count: 'exact', head: true }),
        supabase.from('posts').select('*', { count: 'exact', head: true }),
        supabase.from('content_cycles').select('*', { count: 'exact', head: true }),
      ])
      return {
        hasBrand: (brandCount ?? 0) > 0,
        hasGoals: (goalCount ?? 0) > 0,
        hasPosts: (postCount ?? 0) > 0,
        hasCycle: (cycleCount ?? 0) > 0,
      }
    })(),
  ])

  // Parse settled results with fallbacks
  const [kpis, pipeline, chart, upcoming, goals, activity, onboarding] = results

  return {
    kpis: kpis.status === 'fulfilled' ? kpis.value : { postsThisMonth: 0, postsDelta: null, avgEngagement: null, engagementDelta: null, totalReach: null, reachDelta: null, pendingIdeas: 0 },
    pipelineStatus: pipeline.status === 'fulfilled' ? pipeline.value : { generated: 0, approved: 0, published: 0, total: 0 },
    chartData: chart.status === 'fulfilled' ? chart.value : [],
    upcomingPosts: upcoming.status === 'fulfilled' ? upcoming.value : [],
    goals: goals.status === 'fulfilled' ? goals.value : null,
    recentActivity: activity.status === 'fulfilled' ? activity.value : [],
    onboarding: onboarding.status === 'fulfilled' ? onboarding.value : { hasBrand: false, hasGoals: false, hasPosts: false, hasCycle: false },
  }
}
```

- [ ] **Step 4: Build + commit**

```bash
npm run build
git add src/app/actions/overview.ts supabase/migrations/008_audit_log_rls.sql
git commit -m "feat: add overview server action with 7 parallel data queries"
```

---

## Task 5: Overview Page — UI Components

**Files:**
- Modify: `src/app/dashboard/page.tsx`
- Create: `src/components/overview/OverviewClient.tsx`
- Create: `src/components/overview/KpiCards.tsx`
- Create: `src/components/overview/PipelineStatus.tsx`
- Create: `src/components/overview/EngagementChart.tsx`
- Create: `src/components/overview/QuickActions.tsx`
- Create: `src/components/overview/GoalsProgress.tsx`
- Create: `src/components/overview/UpcomingPosts.tsx`
- Create: `src/components/overview/RecentActivity.tsx`
- Create: `src/components/overview/OnboardingChecklist.tsx`

This is a large task. Implement each component one at a time, building up the overview page incrementally.

- [ ] **Step 1: Replace dashboard page.tsx with Overview**

```tsx
// src/app/dashboard/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getOverviewData } from '@/app/actions/overview'
import { OverviewClient } from '@/components/overview/OverviewClient'

export const dynamic = 'force-dynamic'

export default async function OverviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const data = await getOverviewData()
  return <OverviewClient data={data} userId={user.id} />
}
```

- [ ] **Step 2: Create OverviewClient shell**

```tsx
// src/components/overview/OverviewClient.tsx
'use client'

import type { OverviewData } from '@/app/actions/overview'
import { KpiCards } from './KpiCards'
import { PipelineStatus } from './PipelineStatus'
import { EngagementChart } from './EngagementChart'
import { QuickActions } from './QuickActions'
import { GoalsProgress } from './GoalsProgress'
import { UpcomingPosts } from './UpcomingPosts'
import { RecentActivity } from './RecentActivity'
import { OnboardingChecklist } from './OnboardingChecklist'

interface OverviewClientProps {
  data: OverviewData
  userId: string
}

export function OverviewClient({ data, userId }: OverviewClientProps) {
  const showOnboarding = !data.onboarding.hasBrand || !data.onboarding.hasGoals ||
    !data.onboarding.hasPosts || !data.onboarding.hasCycle

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Overview</h1>
        <p className="text-sm text-muted-foreground">Visão geral do seu marketing</p>
      </div>

      {showOnboarding && (
        <OnboardingChecklist onboarding={data.onboarding} userId={userId} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Main column */}
        <div className="lg:col-span-3 space-y-6">
          <KpiCards kpis={data.kpis} />
          <EngagementChart data={data.chartData} />
          <PipelineStatus pipeline={data.pipelineStatus} />
        </div>

        {/* Right sidebar */}
        <div className="lg:col-span-2 space-y-6">
          <QuickActions pendingCount={data.kpis.pendingIdeas} />
          <GoalsProgress goals={data.goals} />
          <UpcomingPosts posts={data.upcomingPosts} />
          <RecentActivity activities={data.recentActivity} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create KpiCards**

```tsx
// src/components/overview/KpiCards.tsx
import { Card, CardContent } from '@/components/ui/card'
import type { OverviewData } from '@/app/actions/overview'

function formatDelta(value: number | null) {
  if (value === null) return null
  const sign = value >= 0 ? '↑' : '↓'
  const color = value >= 0 ? 'text-green-500' : 'text-red-500'
  return <span className={color}>{sign} {Math.abs(Math.round(value))}%</span>
}

function formatNumber(n: number | null) {
  if (n === null) return 'N/A'
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toString()
}

export function KpiCards({ kpis }: { kpis: OverviewData['kpis'] }) {
  const cards = [
    { label: 'Posts este mês', value: kpis.postsThisMonth.toString(), delta: kpis.postsDelta },
    { label: 'Engagement', value: kpis.avgEngagement !== null ? `${kpis.avgEngagement}%` : 'N/A', delta: kpis.engagementDelta },
    { label: 'Alcance', value: formatNumber(kpis.totalReach), delta: kpis.reachDelta },
    { label: 'Pendentes', value: kpis.pendingIdeas.toString(), delta: null, accent: kpis.pendingIdeas > 0 },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(card => (
        <Card key={card.label}>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{card.label}</p>
            <p className={`text-2xl font-bold mt-1 ${card.accent ? 'text-primary' : 'text-foreground'}`}>
              {card.value}
            </p>
            {card.delta !== null && (
              <p className="text-xs mt-1">{formatDelta(card.delta)}</p>
            )}
            {card.accent && <p className="text-xs text-muted-foreground mt-1">aguardando</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Create PipelineStatus**

```tsx
// src/components/overview/PipelineStatus.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Sparkles } from 'lucide-react'
import type { OverviewData } from '@/app/actions/overview'

export function PipelineStatus({ pipeline }: { pipeline: OverviewData['pipelineStatus'] }) {
  if (pipeline.total === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Sparkles className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Nenhum ciclo ativo</p>
          <p className="text-xs text-muted-foreground mt-1">Execute o pipeline para gerar conteúdo</p>
        </CardContent>
      </Card>
    )
  }

  const bars = [
    { label: 'Geradas', value: pipeline.generated, color: 'bg-primary', pct: 100 },
    { label: 'Aprovadas', value: pipeline.approved, color: 'bg-green-500', pct: pipeline.total > 0 ? (pipeline.approved / pipeline.total) * 100 : 0 },
    { label: 'Publicadas', value: pipeline.published, color: 'bg-blue-500', pct: pipeline.total > 0 ? (pipeline.published / pipeline.total) * 100 : 0 },
  ]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Pipeline do Ciclo</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-4">
        {bars.map(bar => (
          <div key={bar.label}>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-muted-foreground">{bar.label}</span>
              <span className="text-foreground font-medium">{bar.value}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
              <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 5: Create EngagementChart**

```tsx
// src/components/overview/EngagementChart.tsx
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp } from 'lucide-react'

export function EngagementChart({ data }: { data: Array<{ date: string; engagement_rate: number }> }) {
  if (data.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <TrendingUp className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Sem dados de performance</p>
          <p className="text-xs text-muted-foreground mt-1">Publique posts e adicione métricas para ver o gráfico</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Engagement — Últimos 30 dias</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="engGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#C97B4B" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#C97B4B" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(20, 6%, 15%)" />
            <XAxis dataKey="date" tick={{ fill: '#a8a29e', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#a8a29e', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1c1917',
                border: '1px solid #292524',
                borderRadius: '8px',
                color: '#fafaf9',
                fontSize: '12px',
              }}
            />
            <Area type="monotone" dataKey="engagement_rate" stroke="#C97B4B" fill="url(#engGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 6: Create QuickActions**

```tsx
// src/components/overview/QuickActions.tsx
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Eye, FileText } from 'lucide-react'

export function QuickActions({ pendingCount }: { pendingCount: number }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button className="w-full justify-start" asChild>
          <Link href="/dashboard/calendar">
            <Plus className="h-4 w-4 mr-2" />
            Criar post
          </Link>
        </Button>
        <Button variant="secondary" className="w-full justify-between" asChild>
          <Link href="/dashboard/content">
            <span className="flex items-center">
              <Eye className="h-4 w-4 mr-2" />
              Revisar conteúdo
            </span>
            {pendingCount > 0 && (
              <Badge variant="default" className="ml-2">{pendingCount}</Badge>
            )}
          </Link>
        </Button>
        <Button variant="secondary" className="w-full justify-start" asChild>
          <Link href="/dashboard/ads">
            <FileText className="h-4 w-4 mr-2" />
            Ver relatório
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 7: Create GoalsProgress**

```tsx
// src/components/overview/GoalsProgress.tsx
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Target } from 'lucide-react'
import type { OverviewData } from '@/app/actions/overview'

function CircularProgress({ percentage, color }: { percentage: number; color: string }) {
  const radius = 18
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference

  return (
    <svg width="48" height="48" className="shrink-0">
      <circle cx="24" cy="24" r={radius} fill="none" stroke="hsl(var(--secondary))" strokeWidth="3" />
      <circle
        cx="24" cy="24" r={radius} fill="none"
        stroke={color} strokeWidth="3" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset}
        transform="rotate(-90 24 24)"
      />
      <text x="24" y="24" textAnchor="middle" dominantBaseline="central" fill={color} fontSize="10" fontWeight="600">
        {Math.round(percentage)}%
      </text>
    </svg>
  )
}

function getColor(pct: number) {
  if (pct >= 60) return '#22c55e'
  if (pct >= 30) return '#eab308'
  return '#ef4444'
}

export function GoalsProgress({ goals }: { goals: OverviewData['goals'] }) {
  if (!goals || goals.metrics.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Target className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Sem metas definidas</p>
          <p className="text-xs text-muted-foreground mt-1">Defina as metas do mês para acompanhar o progresso</p>
          <Button variant="outline" size="sm" className="mt-3" asChild>
            <Link href="/dashboard/goals">Definir metas</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Metas do Mês</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {goals.metrics.map(metric => {
          const pct = metric.target > 0 ? (metric.current / metric.target) * 100 : 0
          return (
            <div key={metric.label} className="flex items-center gap-3">
              <CircularProgress percentage={Math.min(pct, 100)} color={getColor(pct)} />
              <div>
                <p className="text-sm text-foreground">{metric.label}</p>
                <p className="text-xs text-muted-foreground">
                  {typeof metric.current === 'number' && metric.current >= 1000
                    ? `${(metric.current / 1000).toFixed(1)}K`
                    : metric.current} / {typeof metric.target === 'number' && metric.target >= 1000
                    ? `${(metric.target / 1000).toFixed(1)}K`
                    : metric.target}
                </p>
              </div>
            </div>
          )
        })}
        <Button variant="ghost" size="sm" className="w-full text-muted-foreground" asChild>
          <Link href="/dashboard/goals">Ver todas as metas</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 8: Create UpcomingPosts**

```tsx
// src/components/overview/UpcomingPosts.tsx
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarX2 } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Post {
  id: string
  title: string
  scheduled_at: string
  status: string
}

export function UpcomingPosts({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <CalendarX2 className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Nenhum post agendado</p>
          <p className="text-xs text-muted-foreground mt-1">Crie um post no calendário para começar</p>
          <Button variant="outline" size="sm" className="mt-3" asChild>
            <Link href="/dashboard/calendar">Ir para calendário</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Próximos Posts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {posts.map(post => (
          <div key={post.id} className="flex items-center gap-3">
            <div className="h-8 w-8 shrink-0 rounded-md bg-secondary" />
            <div className="min-w-0">
              <p className="text-sm text-foreground truncate">{post.title || 'Sem título'}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(post.scheduled_at), "EEE · HH'h'", { locale: ptBR })}
              </p>
            </div>
          </div>
        ))}
        <Button variant="ghost" size="sm" className="w-full text-muted-foreground" asChild>
          <Link href="/dashboard/calendar">Ver calendário</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 9: Create RecentActivity**

```tsx
// src/components/overview/RecentActivity.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Activity {
  id: string
  action: string
  entity_type: string
  user_name: string | null
  created_at: string
}

const actionColors: Record<string, string> = {
  approve: 'bg-green-500',
  reject: 'bg-red-500',
  create: 'bg-primary',
  update: 'bg-blue-500',
  delete: 'bg-red-500',
}

function getActionColor(action: string) {
  for (const [key, color] of Object.entries(actionColors)) {
    if (action.toLowerCase().includes(key)) return color
  }
  return 'bg-muted-foreground'
}

export function RecentActivity({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-sm text-muted-foreground">Nenhuma atividade ainda</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Atividade Recente</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {activities.map(activity => (
          <div key={activity.id} className="flex items-start gap-3">
            <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${getActionColor(activity.action)}`} />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                <span className="text-foreground">{activity.user_name || 'Sistema'}</span>
                {' '}{activity.action} ({activity.entity_type})
              </p>
              <p className="text-xs text-muted-foreground/60">
                {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true, locale: ptBR })}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 10: Create OnboardingChecklist**

```tsx
// src/components/overview/OnboardingChecklist.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Check } from 'lucide-react'
import type { OverviewData } from '@/app/actions/overview'

const steps = [
  { key: 'hasBrand' as const, label: 'Configurar marca', href: '/dashboard/brand' },
  { key: null, label: 'Conectar Instagram', href: '#', disabled: true }, // future
  { key: 'hasGoals' as const, label: 'Definir metas do mês', href: '/dashboard/goals' },
  { key: 'hasPosts' as const, label: 'Criar primeiro post', href: '/dashboard/calendar' },
  { key: 'hasCycle' as const, label: 'Executar primeiro pipeline', href: '/dashboard/content' },
]

export function OnboardingChecklist({ onboarding, userId }: { onboarding: OverviewData['onboarding']; userId: string }) {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(`modify-onboarding-${userId}`)
    if (stored === 'dismissed') setDismissed(true)
  }, [userId])

  if (dismissed) return null

  const activeSteps = steps.filter(s => s.key !== null)
  const completed = activeSteps.filter(s => s.key && onboarding[s.key]).length
  const total = activeSteps.length
  const allDone = completed === total

  useEffect(() => {
    if (allDone) {
      localStorage.setItem(`modify-onboarding-${userId}`, 'dismissed')
      setDismissed(true)
    }
  }, [allDone, userId])

  return (
    <Card className="border-primary/20 bg-gradient-to-r from-secondary to-card">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Complete seu setup</p>
            <p className="text-xs text-muted-foreground">{completed} de {total} passos completos</p>
          </div>
          <Progress value={(completed / total) * 100} className="w-24 h-2" />
        </div>
        <div className="space-y-1.5">
          {steps.map(step => {
            const done = step.key ? onboarding[step.key] : false
            const isDisabled = step.disabled
            return (
              <Link
                key={step.key}
                href={step.href}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-secondary"
              >
                <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  done ? 'bg-green-500 border-green-500' : 'border-muted-foreground'
                }`}>
                  {done && <Check className="h-3 w-3 text-white" />}
                </div>
                <span className={done ? 'text-muted-foreground line-through' : isDisabled ? 'text-muted-foreground/50' : 'text-foreground'}>
                  {step.label}{isDisabled && ' (em breve)'}
                </span>
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 11: Build + commit**

```bash
npm run build
git add src/app/dashboard/page.tsx src/components/overview/
git commit -m "feat: add Overview page with KPIs, chart, pipeline, goals, activity"
```

---

## Task 6: Migrate Layout Pages (Calendar, Ideas, Goals)

**Files:**
- Modify: `src/app/dashboard/calendar/page.tsx`
- Modify: `src/components/calendar/CalendarView.tsx`
- Modify: `src/components/calendar/PostCard.tsx`
- Modify: `src/components/calendar/CreatePostModal.tsx`
- Modify: `src/app/dashboard/ideas/page.tsx`
- Modify: `src/components/ideas/IdeasClient.tsx`
- Modify: `src/components/ideas/IdeaCard.tsx`
- Modify: `src/components/ideas/CreateIdeaModal.tsx`
- Modify: `src/components/goals/GoalsClient.tsx`
- Modify: `src/components/goals/GoalCard.tsx`

For each component file, apply these changes:

1. Replace `bg-white` → remove (Card component handles this)
2. Replace `bg-gray-50` → `bg-background`
3. Replace `bg-gray-100` → `bg-secondary`
4. Replace `bg-gray-900` → `bg-card`
5. Replace `text-gray-900` → `text-foreground`
6. Replace `text-gray-500`, `text-gray-400` → `text-muted-foreground`
7. Replace `text-gray-600`, `text-gray-700` → `text-foreground`
8. Replace `border-gray-200`, `border-gray-100` → `border-border`
9. Replace `hover:bg-gray-50`, `hover:bg-gray-100` → `hover:bg-secondary`
10. Replace `bg-blue-600` buttons → use shadcn `<Button>` component
11. Replace `bg-black/40` modal overlays → use shadcn `<Dialog>` component
12. Replace status badges → use shadcn `<Badge>` component
13. Replace `focus:ring-2 focus:ring-blue-500` → use shadcn `<Input>` component
14. Wrap card-style divs in shadcn `<Card>` component
15. Add `toast()` calls after mutations (use `import { toast } from 'sonner'`)

- [ ] **Step 1: Migrate calendar page + CalendarView**

Read current `CalendarView.tsx`, apply color replacements, replace custom buttons with `<Button>`, replace filter dropdowns with `<Select>`. Replace month/week toggle with `<ToggleGroup>`.

- [ ] **Step 2: Migrate PostCard**

Replace status badge divs with `<Badge>`. Replace card wrapper with `<Card>`. Apply dark mode colors.

- [ ] **Step 3: Migrate CreatePostModal → Dialog**

Replace the `fixed inset-0 bg-black/40` overlay + inner div with `<Dialog>`, `<DialogContent>`, `<DialogHeader>`, `<DialogTitle>`. Replace inputs with `<Input>`, selects with `<Select>`, buttons with `<Button>`. Add `toast('Post criado')` on success.

- [ ] **Step 4: Migrate IdeasClient + IdeaCard + CreateIdeaModal**

Same pattern: `<Card>`, `<Badge>`, `<Dialog>`, `<Button>`, `<Input>`. Add `<AlertDialog>` for delete idea confirmation. Add toast notifications.

- [ ] **Step 5: Migrate GoalsClient + GoalCard**

Replace form inputs with `<Input>`, `<Textarea>`. Replace card wrappers with `<Card>`. Add `<Progress>` for goal metrics. Add toast on save.

- [ ] **Step 6: Build + commit**

```bash
npm run build
git add src/app/dashboard/calendar/ src/components/calendar/ src/app/dashboard/ideas/ src/components/ideas/ src/components/goals/
git commit -m "feat: migrate Calendar, Ideas, Goals to shadcn/ui dark mode"
```

---

## Task 7: Migrate Content Pages

**Files:**
- Modify: `src/app/dashboard/content/page.tsx`
- Modify: `src/components/content/ContentReviewClient.tsx`
- Modify: `src/components/content/GeneratedIdeaCard.tsx`
- Modify: `src/components/content/ContentDayGroup.tsx`
- Modify: `src/components/content/ChannelTabs.tsx`
- Modify: `src/components/content/ImageVariationGrid.tsx`
- Modify: `src/components/content/FeedbackModal.tsx`
- Modify: `src/components/content/PostPerformanceForm.tsx`
- Modify: `src/components/content/InstagramLinkInput.tsx`

- [ ] **Step 1: Migrate ContentReviewClient**

Replace `ChannelTabs` usage with `<Tabs>` or `<ToggleGroup>`. Replace status filter with `<Select>`. Apply dark mode colors.

- [ ] **Step 2: Migrate GeneratedIdeaCard**

This is the most complex component (209 lines). Replace:
- Card wrapper → `<Card>`
- All badges → `<Badge>` with appropriate variants
- Expand/collapse → `<Collapsible>`
- Approve/Reject buttons → `<Button>` + `<AlertDialog>` for reject
- Add toast for approve/reject

- [ ] **Step 3: Migrate FeedbackModal → Dialog**

Replace modal overlay with `<Dialog>`. Feedback pills → styled toggle buttons. Add toast on submit.

- [ ] **Step 4: Migrate remaining content components**

ImageVariationGrid, PostPerformanceForm, InstagramLinkInput — apply dark mode colors, replace inputs/buttons with shadcn equivalents.

- [ ] **Step 5: Build + commit**

```bash
npm run build
git add src/app/dashboard/content/ src/components/content/
git commit -m "feat: migrate Content pages to shadcn/ui dark mode"
```

---

## Task 8: Migrate Ads, Brand, References, Users

**Files:**
- Modify: `src/app/dashboard/ads/page.tsx`
- Modify: `src/components/ads/CampaignRow.tsx`
- Modify: `src/components/ads/CampaignChart.tsx`
- Modify: `src/components/brand/BrandContextEditor.tsx`
- Modify: `src/components/references/ReferencesClient.tsx`
- Modify: `src/components/references/CreateReferenceModal.tsx`
- Modify: `src/app/dashboard/users/page.tsx`
- Modify: `src/components/users/UserRow.tsx`

- [ ] **Step 1: Migrate Ads page + components**

CampaignRow: `<Card>`, `<Badge>`, `<Collapsible>`, dark colors. CampaignChart: update recharts colors to use chart palette (#C97B4B primary, grid stroke #292524, axis text #a8a29e). Ads page: `<Card>` for summary cards.

- [ ] **Step 2: Migrate BrandContextEditor**

Replace all inputs with `<Input>`, textareas with `<Textarea>`, save button with `<Button>`. Toast on save. Keep existing `bg-[#C97B4B]` → now just use `<Button>` with default primary variant.

- [ ] **Step 3: Migrate References**

ReferencesClient: `<Card>`, `<Badge>`, `<ToggleGroup>` for type filter. CreateReferenceModal → `<Dialog>`, `<Input>`, `<Textarea>`, `<Select>`. Toast on create/delete.

- [ ] **Step 4: Migrate Users page + UserRow**

Users page: replace HTML table with shadcn `<Table>`, `<TableHeader>`, `<TableRow>`, `<TableCell>`. UserRow: `<Avatar>`, `<Badge>` for role, `<Select>` for role edit, `<Input>` for WhatsApp edit.

- [ ] **Step 5: Build + commit**

```bash
npm run build
git add src/app/dashboard/ads/ src/components/ads/ src/components/brand/ src/components/references/ src/app/dashboard/users/ src/components/users/
git commit -m "feat: migrate Ads, Brand, References, Users to shadcn/ui dark mode"
```

---

## Task 9: Cleanup + Final Verification

**Files:**
- Delete: `src/components/layout/Sidebar.tsx` (replaced by IconRailSidebar)
- Modify: `src/app/layout.tsx` (if body classes need update)

- [ ] **Step 1: Remove old Sidebar**

```bash
rm src/components/layout/Sidebar.tsx
```

- [ ] **Step 2: Verify all pages render**

```bash
npm run build
npm run dev
```

Manually check each page:
- `/dashboard` — Overview with KPIs, chart, pipeline, etc.
- `/dashboard/calendar` — Calendar with dark theme
- `/dashboard/ideas` — Ideas list with dark theme
- `/dashboard/goals` — Goals with dark theme
- `/dashboard/content` — Content review with dark theme
- `/dashboard/ads` — Ads with dark theme
- `/dashboard/brand` — Brand editor with dark theme
- `/dashboard/references` — References with dark theme
- `/dashboard/users` — Users table with dark theme (admin only)

- [ ] **Step 3: Verify responsive**

Check at 320px, 768px, and 1280px widths. Sidebar should be overlay on mobile.

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: complete Dashboard UI/UX overhaul — shadcn/ui + Warm Dark theme"
```

---

## Execution Order Summary

```
Task 1:  shadcn/ui install + theme config     → foundation
Task 2:  Icon Rail Sidebar                     → layout shell
Task 3:  Error boundary + loading skeleton     → state infrastructure
Task 4:  Overview server action + DB           → data layer
Task 5:  Overview UI components (8 blocks)     → new page
Task 6:  Migrate Calendar, Ideas, Goals        → existing pages batch 1
Task 7:  Migrate Content pages                 → existing pages batch 2
Task 8:  Migrate Ads, Brand, References, Users → existing pages batch 3
Task 9:  Cleanup + verification                → final
```
