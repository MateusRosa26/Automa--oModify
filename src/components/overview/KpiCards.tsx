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
