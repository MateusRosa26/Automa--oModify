'use client'

import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { MetaCampaignSnapshotRow } from '@/types/database'

interface CampaignChartProps {
  snapshots: MetaCampaignSnapshotRow[]
  campaignName: string
}

export function CampaignChart({ snapshots, campaignName }: CampaignChartProps) {
  const data = snapshots.map(s => ({
    date: format(new Date(s.date), 'd MMM', { locale: ptBR }),
    Gasto: Number(s.spend.toFixed(2)),
    Alcance: s.reach,
    Cliques: s.clicks,
  }))

  return (
    <div className="mt-4">
      <p className="text-xs font-medium text-muted-foreground mb-3">
        {campaignName} — últimos {snapshots.length} dias
      </p>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
          <Tooltip
            contentStyle={{
              fontSize: 12,
              borderRadius: 8,
              border: '1px solid hsl(var(--border))',
              backgroundColor: 'hsl(var(--card))',
              color: 'hsl(var(--card-foreground))',
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="Gasto" stroke="#C97B4B" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Alcance" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Cliques" stroke="hsl(var(--chart-3))" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
