'use client'

import { useState } from 'react'
import { Plus, Eye, EyeOff, Trash2, Pencil, Search } from 'lucide-react'
import { toggleReference, deleteReference, getReferencesPaginated } from '@/app/actions/inspiration-references'
import { CreateReferenceModal } from './CreateReferenceModal'
import { EditReferenceModal } from './EditReferenceModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import type { InspirationReferenceRow } from '@/types/database'

const TYPE_LABELS: Record<string, string> = {
  visual: 'Visual',
  copy: 'Copy',
  concept: 'Conceito',
}

const TYPE_COLORS: Record<string, string> = {
  visual: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400',
  copy: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
  concept: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
}

interface ReferencesClientProps {
  initialReferences: InspirationReferenceRow[]
  totalCount: number
  canEdit: boolean
}

export function ReferencesClient({ initialReferences, totalCount, canEdit }: ReferencesClientProps) {
  const [references, setReferences] = useState(initialReferences)
  const [loadingMore, setLoadingMore] = useState(false)
  const [filterType, setFilterType] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editingRef, setEditingRef] = useState<InspirationReferenceRow | null>(null)

  const hasMore = references.length < totalCount

  const filtered = references.filter(r => {
    if (filterType !== 'all' && r.type !== filterType) return false
    if (search) {
      const q = search.toLowerCase()
      const matchDesc = r.description.toLowerCase().includes(q)
      const matchUrl = (r.url ?? '').toLowerCase().includes(q)
      const matchTags = (r.tags as string[]).some(t => t.toLowerCase().includes(q))
      const matchPillar = (r.pillar ?? '').toLowerCase().includes(q)
      if (!matchDesc && !matchUrl && !matchTags && !matchPillar) return false
    }
    return true
  })

  async function handleLoadMore() {
    setLoadingMore(true)
    try {
      const { references: moreRefs } = await getReferencesPaginated(references.length)
      setReferences(prev => [...prev, ...moreRefs])
    } catch {
      toast.error('Erro ao carregar mais referências.')
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleToggle(id: string, active: boolean) {
    setToggling(id)
    try {
      await toggleReference(id, !active)
      toast.success(active ? 'Referência desativada' : 'Referência ativada')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao alterar status.')
    } finally {
      setToggling(null)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir esta referência?')) return
    setDeleting(id)
    try {
      await deleteReference(id)
      toast.success('Referência excluída')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir.')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Referências</h1>
          <p className="text-sm text-muted-foreground mt-1">Banco de inspirações visuais, de copy e conceituais para os agentes de IA</p>
        </div>
        {canEdit && (
          <Button
            onClick={() => setShowModal(true)}
          >
            <Plus className="w-4 h-4" />
            Adicionar referência
          </Button>
        )}
      </div>

      {/* Filter tabs and search */}
      <div className="flex gap-2 mb-6 items-center flex-wrap">
        {['all', 'visual', 'copy', 'concept'].map(type => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterType === type
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground hover:bg-muted'
            }`}
          >
            {type === 'all' ? 'Todas' : TYPE_LABELS[type]}
          </button>
        ))}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar referências…"
            className="pl-9"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg">Nenhuma referência ainda</p>
          <p className="text-sm mt-1">Adicione inspirações para melhorar o conteúdo gerado pelos agentes</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-3">
            {filtered.length} de {totalCount} referências
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(ref => (
              <div
                key={ref.id}
                className={`border border-border rounded-lg p-4 ${ref.active ? 'bg-card' : 'bg-secondary opacity-60'}`}
              >
                {/* Type badge */}
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[ref.type]}`}>
                    {TYPE_LABELS[ref.type]}
                  </span>
                  {ref.pillar && (
                    <span className="text-xs text-muted-foreground">{ref.pillar}</span>
                  )}
                </div>

                {/* URL thumbnail */}
                {ref.url && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline block mb-2 truncate"
                  >
                    {ref.url}
                  </a>
                )}

                {/* Description */}
                <p className="text-sm text-foreground mb-3">{ref.description}</p>

                {/* Tags */}
                {ref.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {ref.tags.map(tag => (
                      <span key={tag} className="px-2 py-0.5 bg-secondary text-muted-foreground rounded text-xs">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                {canEdit && (
                  <div className="flex gap-2 pt-2 border-t border-border">
                    <button
                      onClick={() => handleToggle(ref.id, ref.active)}
                      disabled={toggling === ref.id}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      {ref.active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {ref.active ? 'Desativar' : 'Ativar'}
                    </button>
                    <Button variant="ghost" size="icon" onClick={() => setEditingRef(ref)} aria-label="Editar referência">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <button
                      onClick={() => handleDelete(ref.id)}
                      disabled={deleting === ref.id}
                      className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-3 h-3" />
                      Excluir
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-4">
              <Button variant="outline" onClick={handleLoadMore} disabled={loadingMore}>
                {loadingMore ? 'Carregando…' : `Carregar mais (${references.length}/${totalCount})`}
              </Button>
            </div>
          )}
        </>
      )}

      {showModal && (
        <CreateReferenceModal onClose={() => setShowModal(false)} />
      )}

      {editingRef && (
        <EditReferenceModal
          reference={editingRef}
          open={!!editingRef}
          onOpenChange={(open) => { if (!open) setEditingRef(null) }}
        />
      )}
    </div>
  )
}
