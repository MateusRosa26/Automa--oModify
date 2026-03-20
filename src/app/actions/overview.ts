'use server'

import { createClient } from '@/lib/supabase/server'
import { startOfMonth, subMonths, subDays, format } from 'date-fns'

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
  metaAds: {
    totalSpend: number
    totalClicks: number
    totalImpressions: number
    totalConversions: number
    activeCampaigns: number
    spendDelta: number | null
  } | null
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
    // 0: KPIs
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

    // 1: Pipeline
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

    // 2: Chart data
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

    // 3: Upcoming posts
    (async () => {
      const { data } = await supabase.from('posts')
        .select('id, title, scheduled_at, status')
        .eq('status', 'approved')
        .gt('scheduled_at', now.toISOString())
        .order('scheduled_at', { ascending: true })
        .limit(5)
      return data ?? []
    })(),

    // 4: Goals
    (async () => {
      const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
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
      if (goal.engagement_rate_target)
        metrics.push({ label: 'Engagement', current: Math.round(avgEng * 100) / 100, target: goal.engagement_rate_target })
      if (goal.reach_target)
        metrics.push({ label: 'Alcance', current: totalReach, target: goal.reach_target })
      if (goal.followers_target)
        metrics.push({ label: 'Seguidores', current: 0, target: goal.followers_target })
      if (goal.post_frequency) {
        const { count } = await supabase.from('posts').select('*', { count: 'exact', head: true })
          .gte('created_at', monthStart.toISOString())
        metrics.push({ label: 'Posts', current: count ?? 0, target: goal.post_frequency })
      }
      return { month: monthStr, metrics }
    })(),

    // 5: Recent activity
    (async () => {
      const { data } = await supabase.from('audit_log')
        .select('id, action, entity_type, created_at, user_id')
        .order('created_at', { ascending: false })
        .limit(10)
      if (!data || data.length === 0) return []
      const userIds = [...new Set(data.map(a => a.user_id).filter(Boolean))]
      const { data: users } = userIds.length > 0
        ? await supabase.from('users').select('id, name').in('id', userIds)
        : { data: [] }
      const userMap = new Map((users ?? []).map(u => [u.id, u.name]))
      return data.map(a => ({ ...a, user_name: a.user_id ? userMap.get(a.user_id) ?? null : null }))
    })(),

    // 6: Meta Ads
    (async () => {
      const today = format(now, 'yyyy-MM-dd')
      const yesterday = format(subMonths(now, 0), 'yyyy-MM-dd') // today for latest
      const { data: todaySnaps } = await supabase
        .from('meta_campaign_snapshots')
        .select('campaign_id, campaign_name, spend, clicks, impressions, conversions')
        .eq('date', today)

      // If no data today, try yesterday
      const snaps = todaySnaps && todaySnaps.length > 0 ? todaySnaps : await (async () => {
        const yesterdayStr = format(subDays(now, 1), 'yyyy-MM-dd')
        const { data } = await supabase
          .from('meta_campaign_snapshots')
          .select('campaign_id, campaign_name, spend, clicks, impressions, conversions')
          .eq('date', yesterdayStr)
        return data ?? []
      })()

      if (!snaps || snaps.length === 0) return null

      // Dedupe by campaign_id (keep first/latest)
      const byCampaign = new Map<string, typeof snaps[0]>()
      for (const s of snaps) {
        if (!byCampaign.has(s.campaign_id)) byCampaign.set(s.campaign_id, s)
      }
      const unique = Array.from(byCampaign.values())

      const totalSpend = unique.reduce((s, c) => s + c.spend, 0)
      const totalClicks = unique.reduce((s, c) => s + c.clicks, 0)
      const totalImpressions = unique.reduce((s, c) => s + c.impressions, 0)
      const totalConversions = unique.reduce((s, c) => s + c.conversions, 0)

      // Compare with 7 days ago for delta
      const weekAgoStr = format(subDays(now, 7), 'yyyy-MM-dd')
      const { data: weekAgoSnaps } = await supabase
        .from('meta_campaign_snapshots')
        .select('spend')
        .eq('date', weekAgoStr)
      const prevSpend = weekAgoSnaps?.reduce((s, c) => s + c.spend, 0) ?? 0
      const spendDelta = prevSpend > 0 ? Math.round((totalSpend - prevSpend) / prevSpend * 100) : null

      return {
        totalSpend,
        totalClicks,
        totalImpressions,
        totalConversions,
        activeCampaigns: unique.length,
        spendDelta,
      }
    })(),

    // 7: Onboarding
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

  const [kpis, pipeline, chart, upcoming, goals, activity, metaAds, onboarding] = results

  return {
    kpis: kpis.status === 'fulfilled' ? kpis.value : { postsThisMonth: 0, postsDelta: null, avgEngagement: null, engagementDelta: null, totalReach: null, reachDelta: null, pendingIdeas: 0 },
    metaAds: metaAds.status === 'fulfilled' ? metaAds.value : null,
    pipelineStatus: pipeline.status === 'fulfilled' ? pipeline.value : { generated: 0, approved: 0, published: 0, total: 0 },
    chartData: chart.status === 'fulfilled' ? chart.value : [],
    upcomingPosts: upcoming.status === 'fulfilled' ? upcoming.value : [],
    goals: goals.status === 'fulfilled' ? goals.value : null,
    recentActivity: activity.status === 'fulfilled' ? activity.value : [],
    onboarding: onboarding.status === 'fulfilled' ? onboarding.value : { hasBrand: false, hasGoals: false, hasPosts: false, hasCycle: false },
  }
}
