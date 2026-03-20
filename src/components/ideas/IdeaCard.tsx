'use client'

import { useState } from 'react'
import { ChevronDown, MessageSquare, ArrowUpRight, ExternalLink, Trash2, X } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { IdeaRow, IdeaCommentRow, UserRow } from '@/types/database'
import { updateIdeaStatus, addComment, promoteIdeaToPost, deleteIdea, deleteComment } from '@/app/actions/ideas'

const STATUS_COLORS: Record<string, string> = {
  idea: 'bg-stone-100 text-stone-600 dark:bg-stone-500/20 dark:text-stone-400',
  in_development: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400',
  ready: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
}

const STATUS_LABELS: Record<string, string> = {
  idea: 'Ideia',
  in_development: 'Em desenvolvimento',
  ready: 'Pronta',
}

const ORIGIN_LABELS: Record<string, string> = {
  team: 'Equipe',
  ai_assisted: 'IA assistida',
  ai_generated: 'IA gerada',
}

const STATUS_FLOW = ['idea', 'in_development', 'ready'] as const

interface IdeaCardProps {
  idea: IdeaRow
  comments: (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]
  canEdit: boolean
  currentUserId: string
}

export function IdeaCard({ idea, comments, canEdit, currentUserId }: IdeaCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [promoting, setPromoting] = useState(false)
  const [advancingStatus, setAdvancingStatus] = useState(false)

  const currentIndex = STATUS_FLOW.indexOf(idea.status as typeof STATUS_FLOW[number])
  const nextStatus = currentIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIndex + 1] : null

  async function handleAdvanceStatus() {
    if (!nextStatus || !canEdit) return
    setAdvancingStatus(true)
    try {
      await updateIdeaStatus(idea.id, nextStatus)
      toast.success(`Status atualizado para ${STATUS_LABELS[nextStatus]}`)
    } catch (err) {
      toast.error('Erro ao atualizar status: ' + (err instanceof Error ? err.message : 'Erro desconhecido'))
    } finally {
      setAdvancingStatus(false)
    }
  }

  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmittingComment(true)
    try {
      await addComment(idea.id, newComment.trim())
      setNewComment('')
      toast.success('Comentário adicionado')
    } catch (err) {
      toast.error('Erro ao comentar: ' + (err instanceof Error ? err.message : 'Erro desconhecido'))
    } finally {
      setSubmittingComment(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Excluir esta ideia permanentemente?')) return
    try {
      await deleteIdea(idea.id)
      toast.success('Ideia excluída.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir.')
    }
  }

  async function handleDeleteComment(commentId: string) {
    try {
      await deleteComment(commentId)
      toast.success('Comentário excluído.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir comentário.')
    }
  }

  async function handlePromote() {
    if (!canEdit) return
    if (!confirm(`Promover "${idea.title}" para post no calendário?`)) return
    setPromoting(true)
    try {
      await promoteIdeaToPost(idea.id)
      toast.success('Ideia promovida a post')
    } catch (err) {
      toast.error('Erro ao promover: ' + (err instanceof Error ? err.message : 'Erro desconhecido'))
    } finally {
      setPromoting(false)
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-foreground">{idea.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[idea.status]}`}>
                {STATUS_LABELS[idea.status]}
              </span>
              <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                {ORIGIN_LABELS[idea.origin]}
              </span>
            </div>
            {idea.description && (
              <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">{idea.description}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={expanded ? 'Recolher detalhes' : 'Expandir detalhes'}
            onClick={() => setExpanded(e => !e)}
            className="flex-shrink-0"
          >
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </Button>
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{format(new Date(idea.created_at), "d MMM yyyy", { locale: ptBR })}</span>
            <Button
              variant="ghost"
              size="xs"
              aria-label={`Ver ${comments.length} comentário${comments.length !== 1 ? 's' : ''}`}
              onClick={() => setExpanded(e => !e)}
              className="text-xs text-muted-foreground gap-1 h-auto px-1 py-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {comments.length}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && nextStatus && (
              <Button
                size="xs"
                variant="outline"
                onClick={handleAdvanceStatus}
                disabled={advancingStatus}
              >
                {advancingStatus ? '…' : `→ ${STATUS_LABELS[nextStatus]}`}
              </Button>
            )}
            {canEdit && idea.status === 'ready' && (
              <Button
                size="xs"
                onClick={handlePromote}
                disabled={promoting}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                {promoting ? '…' : 'Promover a post'}
              </Button>
            )}
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={handleDelete} className="text-red-500 hover:text-red-600 hover:bg-red-500/10">
                <Trash2 className="h-4 w-4 mr-1" /> Excluir
              </Button>
            )}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border px-5 py-4 space-y-4">
          {idea.description && (
            <p className="text-sm text-foreground whitespace-pre-wrap">{idea.description}</p>
          )}

          {idea.references && idea.references.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">Referências</p>
              <div className="space-y-1">
                {idea.references.map((ref, i) => (
                  <a
                    key={i}
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {ref.label ?? ref.url}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-muted-foreground mb-3">
              Comentários ({comments.length})
            </p>
            <div className="space-y-3 mb-3">
              {comments.map(c => (
                <div key={c.id} className="flex gap-2.5">
                  <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-primary">
                      {c.user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-medium text-foreground">{c.user.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(c.created_at), "d MMM, HH:mm", { locale: ptBR })}
                      </span>
                      {c.user_id === currentUserId && (
                        <button
                          onClick={() => handleDeleteComment(c.id)}
                          className="ml-auto text-muted-foreground hover:text-red-500 transition-colors"
                          aria-label="Excluir comentário"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-foreground mt-0.5">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <Input
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Escreva um comentário…"
                className="flex-1"
              />
              <Button
                type="submit"
                size="sm"
                disabled={submittingComment || !newComment.trim()}
              >
                {submittingComment ? '…' : 'Enviar'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
