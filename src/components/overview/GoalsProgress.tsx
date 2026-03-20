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
          <Button variant="outline" size="sm" className="mt-3" render={<Link href="/dashboard/goals" />}>
            Definir metas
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
        <Button variant="ghost" size="sm" className="w-full text-muted-foreground" render={<Link href="/dashboard/goals" />}>
          Ver todas as metas
        </Button>
      </CardContent>
    </Card>
  )
}
