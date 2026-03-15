'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { IdeaCard } from '@/components/ideas/IdeaCard'
import { CreateIdeaModal } from '@/components/ideas/CreateIdeaModal'
import type { IdeaRow, IdeaCommentRow, UserRow, IdeaStatus } from '@/types/database'

interface IdeasClientProps {
  ideas: IdeaRow[]
  commentsByIdea: Record<string, (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]>
  canEdit: boolean
  currentUserId: string
}

export function IdeasClient({ ideas, commentsByIdea, canEdit, currentUserId }: IdeasClientProps) {
  const [showCreate, setShowCreate] = useState(false)
  const [filterStatus, setFilterStatus] = useState<IdeaStatus | 'todos'>('todos')
  const [filterOrigin, setFilterOrigin] = useState<string>('todos')

  const filtered = ideas.filter(idea => {
    if (filterStatus !== 'todos' && idea.status !== filterStatus) return false
    if (filterOrigin !== 'todos' && idea.origin !== filterOrigin) return false
    return true
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Banco de ideias</h1>
          <p className="text-gray-500 text-sm mt-1">Capture e desenvolva suas ideias de conteúdo</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-3 py-2 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Nova ideia
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as IdeaStatus | 'todos')}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="todos">Todos os status</option>
          <option value="idea">Ideia</option>
          <option value="in_development">Em desenvolvimento</option>
          <option value="ready">Pronta</option>
        </select>

        <select
          value={filterOrigin}
          onChange={e => setFilterOrigin(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="todos">Todas as origens</option>
          <option value="team">Equipe</option>
          <option value="ai_assisted">IA assistida</option>
          <option value="ai_generated">IA gerada</option>
        </select>

        <span className="text-sm text-gray-400">{filtered.length} ideia{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-base">Nenhuma ideia encontrada</p>
          {canEdit && (
            <button
              onClick={() => setShowCreate(true)}
              className="mt-3 text-sm text-blue-600 hover:underline"
            >
              Criar a primeira ideia
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(idea => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              comments={commentsByIdea[idea.id] ?? []}
              canEdit={canEdit}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      )}

      {showCreate && <CreateIdeaModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}
