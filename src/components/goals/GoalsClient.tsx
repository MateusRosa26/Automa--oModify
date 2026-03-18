'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { GoalCard } from '@/components/goals/GoalCard'
import { upsertMonthlyGoal } from '@/app/actions/goals'
import type { MonthlyGoalRow } from '@/types/database'

interface GoalsClientProps {
  goals: MonthlyGoalRow[]
  canEdit: boolean
}

export function GoalsClient({ goals, canEdit }: GoalsClientProps) {
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const currentGoal = goals.find(g => g.month.startsWith(currentMonth))

  const [form, setForm] = useState({
    month: currentMonth,
    followers_target: currentGoal?.followers_target ?? '',
    reach_target: currentGoal?.reach_target ?? '',
    engagement_rate_target: currentGoal?.engagement_rate_target ?? '',
    post_frequency: currentGoal?.post_frequency ?? '',
    strategic_context: currentGoal?.strategic_context ?? '',
    content_priorities: currentGoal?.content_priorities?.join(', ') ?? '',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await upsertMonthlyGoal({
        month: form.month + '-01',
        followers_target: form.followers_target ? Number(form.followers_target) : null,
        reach_target: form.reach_target ? Number(form.reach_target) : null,
        engagement_rate_target: form.engagement_rate_target ? Number(form.engagement_rate_target) : null,
        post_frequency: form.post_frequency ? Number(form.post_frequency) : null,
        strategic_context: form.strategic_context || null,
        content_priorities: form.content_priorities
          ? form.content_priorities.split(',').map(s => s.trim()).filter(Boolean)
          : [],
      })
      setShowForm(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Metas Mensais</h1>
          <p className="text-gray-500 text-sm mt-1">OKRs definidos pelo sistema de agentes ou pela equipe</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowForm(s => !s)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            {currentGoal ? 'Editar mês atual' : 'Definir metas'}
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-5 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Mês</label>
              <input
                type="month"
                value={form.month}
                onChange={e => setForm(f => ({ ...f, month: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Meta de seguidores</label>
              <input
                type="number"
                value={form.followers_target}
                onChange={e => setForm(f => ({ ...f, followers_target: e.target.value }))}
                placeholder="ex: 15000"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Meta de alcance</label>
              <input
                type="number"
                value={form.reach_target}
                onChange={e => setForm(f => ({ ...f, reach_target: e.target.value }))}
                placeholder="ex: 80000"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Taxa de engajamento (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.engagement_rate_target}
                onChange={e => setForm(f => ({ ...f, engagement_rate_target: e.target.value }))}
                placeholder="ex: 4.5"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Frequência de posts/mês</label>
              <input
                type="number"
                value={form.post_frequency}
                onChange={e => setForm(f => ({ ...f, post_frequency: e.target.value }))}
                placeholder="ex: 20"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Prioridades de conteúdo (separadas por vírgula)</label>
              <input
                type="text"
                value={form.content_priorities}
                onChange={e => setForm(f => ({ ...f, content_priorities: e.target.value }))}
                placeholder="ex: Descoberta, Brasilidade, Lifestyle"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Contexto estratégico</label>
            <textarea
              value={form.strategic_context}
              onChange={e => setForm(f => ({ ...f, strategic_context: e.target.value }))}
              placeholder="ex: Mês de lançamento coleção verão — priorizar beachwear"
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Salvando…' : 'Salvar metas'}
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-base">Nenhuma meta definida ainda</p>
          <p className="text-sm mt-1">As metas são definidas automaticamente pelo Agente de Metas ou manualmente aqui.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map(goal => (
            <GoalCard key={goal.id} goal={goal} isCurrent={goal.month.startsWith(currentMonth)} />
          ))}
        </div>
      )}
    </div>
  )
}
