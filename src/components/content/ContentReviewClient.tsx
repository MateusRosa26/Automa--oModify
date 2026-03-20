'use client'

import { useState } from 'react'
import { ContentDayGroup } from '@/components/content/ContentDayGroup'
import { ChannelTabs } from '@/components/content/ChannelTabs'
import type { ContentCycleRow, GeneratedIdeaRow, ImageVariationRow, ContentApprovalStatus } from '@/types/database'

const STATUS_COLORS: Record<string, string> = {
  running: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
  awaiting_approval: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400',
  approved: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
  completed: 'bg-secondary text-muted-foreground',
  failed: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',
}

const STATUS_LABELS: Record<string, string> = {
  running: 'Em execução',
  awaiting_approval: 'Aguardando aprovação',
  approved: 'Aprovado',
  completed: 'Concluído',
  failed: 'Falhou',
}

interface ContentReviewClientProps {
  cycles: ContentCycleRow[]
  ideas: GeneratedIdeaRow[]
  imagesByIdea: Record<string, ImageVariationRow[]>
  canEdit: boolean
}

export function ContentReviewClient({ cycles, ideas, imagesByIdea, canEdit }: ContentReviewClientProps) {
  const [filterStatus, setFilterStatus] = useState<ContentApprovalStatus | 'all'>('all')
  const [channelFilter, setChannelFilter] = useState('all')

  const filteredIdeas = ideas.filter(idea => {
    if (filterStatus !== 'all' && idea.approval_status !== filterStatus) return false
    if (channelFilter !== 'all' && (idea.channel ?? 'instagram') !== channelFilter) return false
    return true
  })

  const ideasByDate: Record<string, GeneratedIdeaRow[]> = {}
  for (const idea of filteredIdeas) {
    const date = idea.scheduled_date
    if (!ideasByDate[date]) ideasByDate[date] = []
    ideasByDate[date].push(idea)
  }

  const sortedDates = Object.keys(ideasByDate).sort()
  const currentCycle = cycles[0] ?? null

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Conteúdo Gerado</h1>
          <p className="text-muted-foreground text-sm mt-1">Revise e aprove o conteúdo criado pelos agentes de IA</p>
        </div>
        {currentCycle && (
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[currentCycle.status]}`}>
            {STATUS_LABELS[currentCycle.status]}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 mb-5">
        <ChannelTabs selected={channelFilter} onChange={setChannelFilter} />
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as ContentApprovalStatus | 'all')}
          className="text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="all">Todos os status</option>
          <option value="pending">Pendente</option>
          <option value="approved">Aprovado</option>
          <option value="rejected">Reprovado</option>
        </select>
        <span className="text-sm text-muted-foreground">
          {filteredIdeas.length} ideia{filteredIdeas.length !== 1 ? 's' : ''} em {sortedDates.length} dia{sortedDates.length !== 1 ? 's' : ''}
        </span>
      </div>

      {sortedDates.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-base">Nenhum conteúdo gerado ainda</p>
          <p className="text-sm mt-1">O conteúdo será gerado automaticamente pelo ciclo quinzenal de agentes.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedDates.map(date => (
            <ContentDayGroup
              key={date}
              date={date}
              ideas={ideasByDate[date]}
              imagesByIdea={imagesByIdea}
              canEdit={canEdit}
            />
          ))}
        </div>
      )}
    </div>
  )
}
