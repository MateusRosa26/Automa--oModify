'use client'

import { useState } from 'react'
import { ChevronDown, MessageSquare, ArrowUpRight, ExternalLink } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { IdeaRow, IdeaCommentRow, UserRow } from '@/types/database'
import { updateIdeaStatus, addComment, promoteIdeaToPost } from '@/app/actions/ideas'

const STATUS_COLORS: Record<string, string> = {
  idea: 'bg-purple-100 text-purple-700',
  in_development: 'bg-yellow-100 text-yellow-700',
  ready: 'bg-green-100 text-green-700',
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
    try { await updateIdeaStatus(idea.id, nextStatus) } finally { setAdvancingStatus(false) }
  }

  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmittingComment(true)
    try {
      await addComment(idea.id, newComment.trim())
      setNewComment('')
    } finally {
      setSubmittingComment(false)
    }
  }

  async function handlePromote() {
    if (!canEdit) return
    if (!confirm(`Promover "${idea.title}" para post no calendário?`)) return
    setPromoting(true)
    try { await promoteIdeaToPost(idea.id) } finally { setPromoting(false) }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-gray-900">{idea.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[idea.status]}`}>
                {STATUS_LABELS[idea.status]}
              </span>
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                {ORIGIN_LABELS[idea.origin]}
              </span>
            </div>
            {idea.description && (
              <p className="text-sm text-gray-600 mt-1.5 line-clamp-2">{idea.description}</p>
            )}
          </div>
          <button onClick={() => setExpanded(e => !e)} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-3 text-xs text-gray-400">
            <span>{format(new Date(idea.created_at), "d MMM yyyy", { locale: ptBR })}</span>
            <button
              onClick={() => setExpanded(e => !e)}
              className="flex items-center gap-1 hover:text-gray-600"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              {comments.length}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && nextStatus && (
              <button
                onClick={handleAdvanceStatus}
                disabled={advancingStatus}
                className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg disabled:opacity-50"
              >
                {advancingStatus ? '…' : `→ ${STATUS_LABELS[nextStatus]}`}
              </button>
            )}
            {canEdit && idea.status === 'ready' && (
              <button
                onClick={handlePromote}
                disabled={promoting}
                className="text-xs bg-green-600 hover:bg-green-700 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 disabled:opacity-50"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                {promoting ? '…' : 'Promover a post'}
              </button>
            )}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-4">
          {idea.description && (
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{idea.description}</p>
          )}

          {idea.references && idea.references.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Referências</p>
              <div className="space-y-1">
                {idea.references.map((ref, i) => (
                  <a
                    key={i}
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {ref.label ?? ref.url}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-gray-500 mb-3">
              Comentários ({comments.length})
            </p>
            <div className="space-y-3 mb-3">
              {comments.map(c => (
                <div key={c.id} className="flex gap-2.5">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-blue-600">
                      {c.user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs font-medium text-gray-700">{c.user.name}</span>
                      <span className="text-xs text-gray-400">
                        {format(new Date(c.created_at), "d MMM, HH:mm", { locale: ptBR })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 mt-0.5">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <input
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Escreva um comentário…"
                className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1.5 rounded-lg disabled:opacity-50"
              >
                {submittingComment ? '…' : 'Enviar'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
