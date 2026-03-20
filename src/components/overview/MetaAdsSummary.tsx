'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Megaphone, DollarSign, MousePointerClick, Eye, Target } from 'lucide-react'
import type { OverviewData } from '@/app/actions/overview'
import Link from 'next/link'

function formatDelta(value: number | null) {
  if (value === null) return null
  const sign = value >= 0 ? '↑' : '↓'
  const color = value >= 0 ? 'text-green-500' : 'text-red-500'
  return <span className={color}>{sign} {Math.abs(value)}%</span>
}

function formatNumber(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString('pt-BR')
}

export function MetaAdsSummary({ metaAds }: { metaAds: OverviewData['metaAds'] }) {
  if (!metaAds) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Megaphone className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Sem dados de Meta Ads</p>
          <p className="text-xs text-muted-foreground mt-1">Os dados são coletados automaticamente via n8n</p>
        </CardContent>
      </Card>
    )
  }

  const items = [
    { icon: DollarSign, label: 'Gasto', value: `R$ ${metaAds.totalSpend.toFixed(2)}`, delta: metaAds.spendDelta },
    { icon: MousePointerClick, label: 'Cliques', value: formatNumber(metaAds.totalClicks), delta: null },
    { icon: Eye, label: 'Impressões', value: formatNumber(metaAds.totalImpressions), delta: null },
    { icon: Target, label: 'Conversões', value: formatNumber(metaAds.totalConversions), delta: null },
  ]

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Meta Ads</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {metaAds.activeCampaigns} campanha{metaAds.activeCampaigns !== 1 ? 's' : ''}
            </Badge>
            <Link href="/dashboard/ads" className="text-xs text-primary hover:underline">
              Ver detalhes
            </Link>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {items.map(({ icon: Icon, label, value, delta }) => (
            <div key={label} className="flex items-start gap-2">
              <div className="rounded-md bg-muted p-1.5">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-semibold text-foreground">{value}</p>
                {delta !== null && <p className="text-xs">{formatDelta(delta)}</p>}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
