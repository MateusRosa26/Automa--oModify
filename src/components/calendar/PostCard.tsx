'use client'

import { useState } from 'react'
import { Instagram, Facebook, Twitter, Youtube, ExternalLink, ChevronDown, Trash2, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { PostRow, UserRow } from '@/types/database'
import { updatePostStatus, deletePost } from '@/app/actions/posts'
import { EditPostModal } from './EditPostModal'

const PLATFORM_ICONS: Record<string, React.ReactNode> = {
  instagram: <Instagram className="w-3 h-3" />,
  facebook: <Facebook className="w-3 h-3" />,
  twitter: <Twitter className="w-3 h-3" />,
  youtube: <Youtube className="w-3 h-3" />,
}

const STATUS_COLORS: Record<string, string> = {
  idea: 'bg-stone-100 text-stone-600 dark:bg-stone-500/20 dark:text-stone-400',
  draft: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400',
  approved: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
  published: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
}

const STATUS_LABELS: Record<string, string> = {
  idea: 'Ideia',
  draft: 'Rascunho',
  approved: 'Aprovado',
  published: 'Publicado',
}

const STATUS_FLOW = ['idea', 'draft', 'approved', 'published'] as const

interface PostCardProps {
  post: PostRow
  users: Pick<UserRow, 'id' | 'name'>[]
  canEdit: boolean
}

export function PostCard({ post, users, canEdit }: PostCardProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)

  const currentIndex = STATUS_FLOW.indexOf(post.status as typeof STATUS_FLOW[number])
  const nextStatus = currentIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIndex + 1] : null

  async function handleAdvanceStatus() {
    if (!nextStatus || !canEdit) return
    setLoading(true)
    try {
      await updatePostStatus(post.id, nextStatus)
      toast.success(`Status atualizado para ${STATUS_LABELS[nextStatus]}`)
    } catch (err) {
      toast.error('Erro ao atualizar status: ' + (err instanceof Error ? err.message : 'Erro desconhecido'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <div
      draggable={canEdit}
      onDragStart={(e) => {
        e.stopPropagation()
        e.dataTransfer.setData('text/plain', post.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      className={`bg-card border border-border rounded-lg p-3 hover:ring-1 hover:ring-foreground/10 transition-shadow ${canEdit ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{post.title}</p>
          <div className="flex items-center gap-1 mt-1 flex-wrap">
            {post.platforms.map(p => (
              <span key={p} className="inline-flex items-center gap-0.5 text-xs text-muted-foreground bg-secondary border border-border rounded px-1.5 py-0.5">
                {PLATFORM_ICONS[p] ?? null}
                {p}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[post.status]}`}>
            {STATUS_LABELS[post.status]}
          </span>
          {canEdit && (
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={open ? 'Recolher detalhes' : 'Expandir detalhes'}
              onClick={() => setOpen(o => !o)}
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </Button>
          )}
        </div>
      </div>

      {post.scheduled_at && (
        <p className="text-xs text-muted-foreground mt-1.5">
          {new Date(post.scheduled_at).toLocaleString('pt-BR', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
          })}
        </p>
      )}

      {open && canEdit && (
        <div className="mt-2 pt-2 border-t border-border flex items-center gap-2">
          {nextStatus && (
            <Button
              size="xs"
              onClick={handleAdvanceStatus}
              disabled={loading}
            >
              {loading ? '…' : `→ ${STATUS_LABELS[nextStatus]}`}
            </Button>
          )}
          {canEdit && (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4 mr-1" /> Editar
            </Button>
          )}
          {post.creative_url && (
            <a
              href={post.creative_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline flex items-center gap-0.5"
            >
              <ExternalLink className="w-3 h-3" /> Criativo
            </a>
          )}
          <Button
            variant="destructive"
            size="icon-xs"
            aria-label="Excluir post"
            className="ml-auto"
            onClick={async () => {
              if (!confirm('Excluir este post?')) return
              setLoading(true)
              try {
                await deletePost(post.id)
                toast.success('Post excluído')
              } catch (err) {
                toast.error('Erro ao excluir: ' + (err instanceof Error ? err.message : 'Erro desconhecido'))
              } finally {
                setLoading(false)
              }
            }}
            disabled={loading}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      )}
    </div>
    {editing && (
      <EditPostModal post={post} users={users} open={editing} onOpenChange={setEditing} />
    )}
    </>
  )
}
