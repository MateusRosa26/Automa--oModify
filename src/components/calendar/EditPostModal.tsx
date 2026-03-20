'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { updatePost } from '@/app/actions/posts'
import { toast } from 'sonner'
import type { PostRow, UserRow, PostStatus } from '@/types/database'

const PLATFORMS = ['instagram', 'facebook', 'twitter', 'youtube', 'tiktok', 'linkedin']
const STATUSES = ['idea', 'draft', 'approved', 'published'] as PostStatus[]

const STATUS_LABELS: Record<PostStatus, string> = {
  idea: 'Ideia',
  draft: 'Rascunho',
  approved: 'Aprovado',
  published: 'Publicado',
}

interface EditPostModalProps {
  post: PostRow
  users: Pick<UserRow, 'id' | 'name'>[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditPostModal({ post, users, open, onOpenChange }: EditPostModalProps) {
  const [form, setForm] = useState({
    title: post.title,
    platforms: post.platforms as string[],
    status: post.status as PostStatus,
    scheduled_at: post.scheduled_at ? post.scheduled_at.slice(0, 16) : '',
    assigned_to: post.assigned_to ?? '',
    creative_url: post.creative_url ?? '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function togglePlatform(p: string) {
    setForm(prev => ({
      ...prev,
      platforms: prev.platforms.includes(p)
        ? prev.platforms.filter(x => x !== p)
        : [...prev.platforms, p],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    setLoading(true)
    setError(null)
    try {
      await updatePost(post.id, {
        title: form.title.trim(),
        platforms: form.platforms,
        status: form.status,
        scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
        assigned_to: form.assigned_to || null,
        creative_url: form.creative_url || null,
      })
      toast.success('Post atualizado')
      onOpenChange(false)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar post'
      setError(msg)
      toast.error('Erro: ' + msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogTitle>Editar Post</DialogTitle>
        <DialogDescription className="sr-only">
          Edite os campos do post e clique em Salvar para confirmar.
        </DialogDescription>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Título *</label>
            <Input
              value={form.title}
              onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
              required
              placeholder="Ex: Promoção de fim de semana"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Plataformas</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map(p => (
                <Button
                  key={p}
                  type="button"
                  variant={form.platforms.includes(p) ? 'default' : 'outline'}
                  size="xs"
                  onClick={() => togglePlatform(p)}
                  className="rounded-full capitalize"
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Status</label>
              <select
                value={form.status}
                onChange={e => setForm(prev => ({ ...prev, status: e.target.value as PostStatus }))}
                className="w-full text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {STATUSES.map(s => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Data/hora</label>
              <Input
                type="datetime-local"
                value={form.scheduled_at}
                onChange={e => setForm(prev => ({ ...prev, scheduled_at: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Responsável</label>
            <select
              value={form.assigned_to}
              onChange={e => setForm(prev => ({ ...prev, assigned_to: e.target.value }))}
              className="w-full text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
              value={form.creative_url}
              onChange={e => setForm(prev => ({ ...prev, creative_url: e.target.value }))}
              placeholder="https://drive.google.com/…"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
