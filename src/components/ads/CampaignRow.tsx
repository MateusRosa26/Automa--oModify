'use client'

import { useState } from 'react'
import { AlertTriangle, TrendingDown, ChevronDown } from 'lucide-react'
import type { MetaCampaignSnapshotRow } from '@/types/database'
import { CampaignChart } from './CampaignChart'

interface CampaignRowProps {
  campaignId: string
  campaignName: string
  latest: MetaCampaignSnapshotRow
  snapshots: MetaCampaignSnapshotRow[]
  previous: MetaCampaignSnapshotRow | null
  dailyBudget?: number
}

function pct(current: number, previous: number): number {
  if (previous === 0) return 0
  return ((current - previous) / previous) * 100
}

function Delta({ value }: { value: number }) {
  const color = value > 0 ? 'text-green-600' : value < 0 ? 'text-red-600' : 'text-gray-400'
  return (
    <span className={`text-xs ${color}`}>
      {value > 0 ? '+' : ''}{value.toFixed(1)}%
    </span>
  )
}

export function CampaignRow({ campaignId, campaignName, latest, snapshots, previous, dailyBudget }: CampaignRowProps) {
  const [expanded, setExpanded] = useState(false)

  const spendDelta = previous ? pct(latest.spend, previous.spend) : 0
  const clicksDelta = previous ? pct(latest.clicks, previous.clicks) : 0

  const budgetUsagePct = dailyBudget ? (latest.spend / dailyBudget) * 100 : null
  const nearBudgetLimit = budgetUsagePct !== null && budgetUsagePct >= 85
  const underperforming = latest.clicks < 10 || (clicksDelta < -30 && previous !== null)

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div
        className="px-5 py-4 flex items-center gap-4 cursor-pointer hover:bg-gray-50"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Name + alerts */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900 truncate">{campaignName}</span>
            {nearBudgetLimit && (
              <span className="flex items-center gap-0.5 text-xs text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded-full">
                <AlertTriangle className="w-3 h-3" /> Orçamento
              </span>
            )}
            {underperforming && (
              <span className="flex items-center gap-0.5 text-xs text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full">
                <TrendingDown className="w-3 h-3" /> Baixo desempenho
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-0.5">
            {snapshots.length} dias de histórico
          </p>
        </div>

        {/* Metrics */}
        <div className="hidden sm:grid grid-cols-5 gap-6 text-right">
          <div>
            <p className="text-xs text-gray-400">Gasto</p>
            <p className="text-sm font-medium text-gray-900">R$ {latest.spend.toFixed(2)}</p>
            <Delta value={spendDelta} />
          </div>
          <div>
            <p className="text-xs text-gray-400">Alcance</p>
            <p className="text-sm font-medium text-gray-900">{latest.reach.toLocaleString('pt-BR')}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Impressões</p>
            <p className="text-sm font-medium text-gray-900">{latest.impressions.toLocaleString('pt-BR')}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Cliques</p>
            <p className="text-sm font-medium text-gray-900">{latest.clicks.toLocaleString('pt-BR')}</p>
            <Delta value={clicksDelta} />
          </div>
          <div>
            <p className="text-xs text-gray-400">CPC</p>
            <p className="text-sm font-medium text-gray-900">R$ {latest.cpc.toFixed(2)}</p>
          </div>
        </div>

        <ChevronDown className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 pb-5">
          {budgetUsagePct !== null && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Uso do orçamento diário</span>
                <span>{budgetUsagePct.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    budgetUsagePct >= 90 ? 'bg-red-500' :
                    budgetUsagePct >= 75 ? 'bg-orange-400' : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(budgetUsagePct, 100)}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 text-center">
            {[
              { label: 'Conversões', value: latest.conversions.toLocaleString('pt-BR') },
              { label: 'CPM', value: `R$ ${latest.cpm.toFixed(2)}` },
              { label: 'CTR', value: latest.impressions > 0 ? `${((latest.clicks / latest.impressions) * 100).toFixed(2)}%` : '—' },
              { label: 'Conv. Rate', value: latest.clicks > 0 ? `${((latest.conversions / latest.clicks) * 100).toFixed(2)}%` : '—' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-base font-semibold text-gray-900 mt-0.5">{value}</p>
              </div>
            ))}
          </div>

          <CampaignChart snapshots={snapshots} campaignName={campaignName} />
        </div>
      )}
    </div>
  )
}
