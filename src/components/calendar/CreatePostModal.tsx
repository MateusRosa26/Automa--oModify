'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createPost } from '@/app/actions/posts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import type { UserRow, PostStatus } from '@/types/database'

const PLATFORMS = ['instagram', 'facebook', 'twitter', 'youtube', 'tiktok', 'linkedin']

interface CreatePostModalProps {
  onClose: () => void
  users: Pick<UserRow, 'id' | 'name'>[]
  defaultDate?: string
}

export function CreatePostModal({ onClose, users, defaultDate }: CreatePostModalProps) {
  const [title, setTitle] = useState('')
  const [platforms, setPlatforms] = useState<string[]>([])
  const [status, setStatus] = useState<PostStatus>('draft')
  const [scheduledAt, setScheduledAt] = useState(defaultDate ?? '')
  const [assignedTo, setAssignedTo] = useState('')
  const [creativeUrl, setCreativeUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function togglePlatform(p: string) {
    setPlatforms(prev =>
      prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)
    setError(null)
    try {
      await createPost({
        title: title.trim(),
        platforms,
        scheduledAt: scheduledAt || null,
        assignedTo: assignedTo || null,
        creativeUrl: creativeUrl || null,
        status,
      })
      toast.success('Post criado')
      onClose()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar post'
      setError(msg)
      toast.error('Erro: ' + msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo post</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Título *</label>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              placeholder="Ex: Promoção de fim de semana"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Plataformas</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors capitalize ${
                    platforms.includes(p)
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'border-border text-muted-foreground hover:border-primary/50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as PostStatus)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="idea">Ideia</option>
                <option value="draft">Rascunho</option>
                <option value="approved">Aprovado</option>
                <option value="published">Publicado</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Data/hora</label>
              <Input
                type="datetime-local"
                value={scheduledAt}
                onChange={e => setScheduledAt(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Responsável</label>
            <select
              value={assignedTo}
              onChange={e => setAssignedTo(e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">— nenhum —</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Link do criativo</label>
            <Input
              type="url"
              value={creativeUrl}
              onChange={e => setCreativeUrl(e.target.value)}
              placeholder="https://drive.google.com/…"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Criando…' : 'Criar post'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
