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
      <p className="text-xs font-medium text-gray-500 mb-3">
        {campaignName} — últimos {snapshots.length} dias
      </p>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="Gasto" stroke="#3b82f6" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Alcance" stroke="#8b5cf6" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="Cliques" stroke="#10b981" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
