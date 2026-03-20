'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { createIdea } from '@/app/actions/ideas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import type { IdeaOrigin, IdeaReference } from '@/types/database'

export function CreateIdeaModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [origin, setOrigin] = useState<IdeaOrigin>('team')
  const [references, setReferences] = useState<IdeaReference[]>([])
  const [refUrl, setRefUrl] = useState('')
  const [refLabel, setRefLabel] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function addReference() {
    if (!refUrl.trim()) return
    setReferences(prev => [...prev, { url: refUrl.trim(), label: refLabel.trim() || undefined }])
    setRefUrl('')
    setRefLabel('')
  }

  function removeReference(i: number) {
    setReferences(prev => prev.filter((_, idx) => idx !== i))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setLoading(true)
    setError(null)
    try {
      await createIdea({
        title: title.trim(),
        description: description.trim() || null,
        origin,
        references,
      })
      toast.success('Ideia criada')
      onClose()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar ideia'
      setError(msg)
      toast.error('Erro: ' + msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova ideia</DialogTitle>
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
              placeholder="Ex: Campanha de verão com influencers"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Descrição</label>
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              placeholder="Descreva a ideia com detalhes…"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Origem</label>
            <select
              value={origin}
              onChange={e => setOrigin(e.target.value as IdeaOrigin)}
              className="w-full text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="team">Equipe</option>
              <option value="ai_assisted">IA assistida</option>
              <option value="ai_generated">IA gerada</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Referências</label>
            {references.length > 0 && (
              <div className="space-y-1 mb-3">
                {references.map((ref, i) => (
                  <div key={i} className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-2">
                    <span className="flex-1 text-xs text-foreground truncate">
                      {ref.label ?? ref.url}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Remover referência"
                      onClick={() => removeReference(i)}
                      className="text-destructive/60 hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input
                type="url"
                value={refUrl}
                onChange={e => setRefUrl(e.target.value)}
                placeholder="URL da referência"
                className="flex-1 text-xs"
              />
              <Input
                value={refLabel}
                onChange={e => setRefLabel(e.target.value)}
                placeholder="Rótulo (opcional)"
                className="w-28 text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Adicionar referência"
                onClick={addReference}
                disabled={!refUrl.trim()}
              >
                <Plus className="w-5 h-5" />
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Criando…' : 'Criar ideia'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
