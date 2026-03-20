'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { addDays, format } from 'date-fns'
import { toast } from 'sonner'
import { ContentDayGroup } from '@/components/content/ContentDayGroup'
import { ChannelTabs } from '@/components/content/ChannelTabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { createCycle } from '@/app/actions/cycles'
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
  goals: Array<{ id: string; month: string }>
}

const today = new Date()
const defaultStartDate = format(today, 'yyyy-MM-dd')
const defaultEndDate = format(addDays(today, 14), 'yyyy-MM-dd')

export function ContentReviewClient({ cycles, ideas, imagesByIdea, canEdit, goals }: ContentReviewClientProps) {
  const [filterStatus, setFilterStatus] = useState<ContentApprovalStatus | 'all'>('pending')
  const [channelFilter, setChannelFilter] = useState('all')
  const [showCreateCycle, setShowCreateCycle] = useState(false)
  const [cycleForm, setCycleForm] = useState({
    startDate: defaultStartDate,
    endDate: defaultEndDate,
    goalId: '',
  })
  const [creatingCycle, setCreatingCycle] = useState(false)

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

  async function handleCreateCycle() {
    if (!cycleForm.startDate || !cycleForm.endDate) {
      toast.error('Defina as datas do ciclo.')
      return
    }
    setCreatingCycle(true)
    try {
      await createCycle({
        cycleStart: cycleForm.startDate,
        cycleEnd: cycleForm.endDate,
        goalId: cycleForm.goalId || null,
      })
      toast.success('Ciclo criado com sucesso!')
      setShowCreateCycle(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar ciclo.')
    } finally {
      setCreatingCycle(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Conteúdo Gerado</h1>
          <p className="text-muted-foreground text-sm mt-1">Revise e aprove o conteúdo criado pelos agentes de IA</p>
        </div>
        <div className="flex items-center gap-2">
          {currentCycle && (
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[currentCycle.status]}`}>
              {STATUS_LABELS[currentCycle.status]}
            </span>
          )}
          {canEdit && (
            <Button size="sm" onClick={() => setShowCreateCycle(true)}>
              <Plus className="h-4 w-4 mr-1" /> Novo Ciclo
            </Button>
          )}
        </div>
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

      <Dialog open={showCreateCycle} onOpenChange={(open) => { if (!open) setShowCreateCycle(false) }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Novo Ciclo</DialogTitle>
            <DialogDescription>Defina o período do ciclo de conteúdo</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Data de início</label>
              <Input
                type="date"
                value={cycleForm.startDate}
                onChange={e => setCycleForm(prev => ({ ...prev, startDate: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Data de fim</label>
              <Input
                type="date"
                value={cycleForm.endDate}
                onChange={e => setCycleForm(prev => ({ ...prev, endDate: e.target.value }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Meta (opcional)</label>
              <select
                value={cycleForm.goalId}
                onChange={e => setCycleForm(prev => ({ ...prev, goalId: e.target.value }))}
                className="w-full text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Nenhuma meta</option>
                {goals.map(goal => (
                  <option key={goal.id} value={goal.id}>{goal.month}</option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setShowCreateCycle(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleCreateCycle} disabled={creatingCycle}>
              {creatingCycle ? 'Criando…' : 'Criar Ciclo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
