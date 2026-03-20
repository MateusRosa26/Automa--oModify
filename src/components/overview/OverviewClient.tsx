'use client'

import type { OverviewData } from '@/app/actions/overview'
import { KpiCards } from './KpiCards'
import { PipelineStatus } from './PipelineStatus'
import { EngagementChart } from './EngagementChart'
import { QuickActions } from './QuickActions'
import { GoalsProgress } from './GoalsProgress'
import { UpcomingPosts } from './UpcomingPosts'
import { RecentActivity } from './RecentActivity'
import { MetaAdsSummary } from './MetaAdsSummary'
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
        <div className="lg:col-span-3 space-y-6">
          <KpiCards kpis={data.kpis} />
          <EngagementChart data={data.chartData} />
          <MetaAdsSummary metaAds={data.metaAds} />
          <PipelineStatus pipeline={data.pipelineStatus} />
        </div>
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
