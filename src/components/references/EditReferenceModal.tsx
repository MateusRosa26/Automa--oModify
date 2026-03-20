'use client'

import { useState } from 'react'
import { updateReference } from '@/app/actions/inspiration-references'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import type { InspirationReferenceRow } from '@/types/database'

const TAG_OPTIONS = [
  'editorial', 'organic', 'collage', 'hook', 'carousel',
  'storytelling', 'minimalista', 'brasilidade', 'outdoor', 'lifestyle',
]

const PILLAR_OPTIONS = [
  'Transparência', 'Descoberta', 'Confiança', 'Comunidade', 'Lifestyle consciente', 'Brasilidade',
]

interface EditReferenceModalProps {
  reference: InspirationReferenceRow
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditReferenceModal({ reference, open, onOpenChange }: EditReferenceModalProps) {
  const [url, setUrl] = useState(reference.url ?? '')
  const [description, setDescription] = useState(reference.description)
  const [tags, setTags] = useState<string[]>(reference.tags)
  const [pillar, setPillar] = useState(reference.pillar ?? '')
  const [saving, setSaving] = useState(false)

  function toggleTag(tag: string) {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!description.trim()) return
    setSaving(true)
    try {
      await updateReference(reference.id, {
        url: url.trim() || undefined,
        description: description.trim(),
        tags,
        pillar: pillar || undefined,
      })
      toast.success('Referência atualizada')
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Referência</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">URL (opcional)</label>
            <Input
              type="url"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Descrição</label>
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="O que você gostou nesta referência? Descreva o estilo, tom, composição..."
              rows={3}
              required
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Tags</label>
            <div className="flex flex-wrap gap-2">
              {TAG_OPTIONS.map(tag => (
                <Button
                  key={tag}
                  type="button"
                  variant={tags.includes(tag) ? 'default' : 'secondary'}
                  size="xs"
                  onClick={() => toggleTag(tag)}
                  className={tags.includes(tag) ? 'bg-primary/20 text-primary hover:bg-primary/30' : ''}
                >
                  {tag}
                </Button>
              ))}
            </div>
          </div>

          {/* Pillar */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Pilar (opcional)</label>
            <select
              value={pillar}
              onChange={e => setPillar(e.target.value)}
              className="w-full text-sm rounded-lg border border-input bg-card text-foreground px-2.5 py-1.5 focus:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">Nenhum</option>
              {PILLAR_OPTIONS.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Submit */}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || !description.trim()}
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
