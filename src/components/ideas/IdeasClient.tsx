'use client'

import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { IdeaCard } from '@/components/ideas/IdeaCard'
import { CreateIdeaModal } from '@/components/ideas/CreateIdeaModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { getIdeasPaginated, getCommentsForIdeas } from '@/app/actions/ideas'
import type { IdeaRow, IdeaCommentRow, UserRow, IdeaStatus } from '@/types/database'

interface IdeasClientProps {
  initialIdeas: IdeaRow[]
  initialComments: Record<string, (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]>
  totalCount: number
  canEdit: boolean
  currentUserId: string
}

export function IdeasClient({ initialIdeas, initialComments, totalCount, canEdit, currentUserId }: IdeasClientProps) {
  const [ideas, setIdeas] = useState(initialIdeas)
  const [commentsByIdea, setCommentsByIdea] = useState(initialComments)
  const [loadingMore, setLoadingMore] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [filterStatus, setFilterStatus] = useState<IdeaStatus | 'todos'>('todos')
  const [filterOrigin, setFilterOrigin] = useState<string>('todos')
  const [search, setSearch] = useState('')

  const hasMore = ideas.length < totalCount

  const filtered = ideas.filter(idea => {
    if (filterStatus !== 'todos' && idea.status !== filterStatus) return false
    if (filterOrigin !== 'todos' && idea.origin !== filterOrigin) return false
    if (search) {
      const q = search.toLowerCase()
      if (!idea.title.toLowerCase().includes(q) && !(idea.description ?? '').toLowerCase().includes(q)) return false
    }
    return true
  })

  async function handleLoadMore() {
    setLoadingMore(true)
    try {
      const { ideas: moreIdeas } = await getIdeasPaginated(ideas.length)
      const moreComments = await getCommentsForIdeas(moreIdeas.map(i => i.id))
      setIdeas(prev => [...prev, ...moreIdeas])
      setCommentsByIdea(prev => ({ ...prev, ...moreComments }))
    } catch (err) {
      toast.error('Erro ao carregar mais ideias.')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Banco de ideias</h1>
          <p className="text-muted-foreground text-sm mt-1">Capture e desenvolva suas ideias de conteúdo</p>
        </div>
        {canEdit && (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4" />
            Nova ideia
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar ideias…"
            className="pl-9"
          />
        </div>

        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value as IdeaStatus | 'todos')}
          className="text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="todos">Todos os status</option>
          <option value="idea">Ideia</option>
          <option value="in_development">Em desenvolvimento</option>
          <option value="ready">Pronta</option>
        </select>

        <select
          value={filterOrigin}
          onChange={e => setFilterOrigin(e.target.value)}
          className="text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="todos">Todas as origens</option>
          <option value="team">Equipe</option>
          <option value="ai_assisted">IA assistida</option>
          <option value="ai_generated">IA gerada</option>
        </select>

        <span className="text-sm text-muted-foreground">
          {filtered.length} de {totalCount} ideia{totalCount !== 1 ? 's' : ''}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-base">Nenhuma ideia encontrada</p>
          {canEdit && (
            <Button
              variant="link"
              onClick={() => setShowCreate(true)}
              className="mt-3"
            >
              Criar a primeira ideia
            </Button>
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

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="outline" onClick={handleLoadMore} disabled={loadingMore}>
            {loadingMore ? 'Carregando…' : `Carregar mais (${ideas.length}/${totalCount})`}
          </Button>
        </div>
      )}

      {showCreate && <CreateIdeaModal onClose={() => setShowCreate(false)} />}
    </div>
  )
}
