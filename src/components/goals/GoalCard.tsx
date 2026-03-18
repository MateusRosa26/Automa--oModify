'use client'

import { useState } from 'react'
import { ChevronDown, Users, Eye, TrendingUp, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { MonthlyGoalRow } from '@/types/database'

interface GoalCardProps {
  goal: MonthlyGoalRow
  isCurrent: boolean
}

export function GoalCard({ goal, isCurrent }: GoalCardProps) {
  const [expanded, setExpanded] = useState(isCurrent)

  const monthLabel = format(new Date(goal.month + 'T12:00:00'), 'MMMM yyyy', { locale: ptBR })

  return (
    <div className={`bg-white border rounded-xl shadow-sm ${isCurrent ? 'border-blue-300 ring-1 ring-blue-100' : 'border-gray-200'}`}>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-gray-900 capitalize">{monthLabel}</h3>
            {isCurrent && (
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Mês atual</span>
            )}
          </div>
          <button onClick={() => setExpanded(e => !e)} className="text-gray-400 hover:text-gray-600">
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-6 mt-3 text-sm">
          {goal.followers_target && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <Users className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.followers_target.toLocaleString('pt-BR')} seguidores</span>
            </div>
          )}
          {goal.reach_target && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <Eye className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.reach_target.toLocaleString('pt-BR')} alcance</span>
            </div>
          )}
          {goal.engagement_rate_target && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <TrendingUp className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.engagement_rate_target}% engajamento</span>
            </div>
          )}
          {goal.post_frequency && (
            <div className="flex items-center gap-1.5 text-gray-600">
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
              <span>{goal.post_frequency} posts/mês</span>
            </div>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-3">
          {goal.strategic_context && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Contexto estratégico</p>
              <p className="text-sm text-gray-700">{goal.strategic_context}</p>
            </div>
          )}
          {goal.content_priorities.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1.5">Prioridades de conteúdo</p>
              <div className="flex flex-wrap gap-1.5">
                {goal.content_priorities.map((p, i) => (
                  <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
