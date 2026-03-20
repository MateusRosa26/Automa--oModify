'use client'

import { useState } from 'react'
import { createReference } from '@/app/actions/inspiration-references'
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

const TAG_OPTIONS = [
  'editorial', 'organic', 'collage', 'hook', 'carousel',
  'storytelling', 'minimalista', 'brasilidade', 'outdoor', 'lifestyle',
]

const PILLAR_OPTIONS = [
  'Transparência', 'Descoberta', 'Confiança', 'Comunidade', 'Lifestyle consciente', 'Brasilidade',
]

interface CreateReferenceModalProps {
  onClose: () => void
}

export function CreateReferenceModal({ onClose }: CreateReferenceModalProps) {
  const [type, setType] = useState<'visual' | 'copy' | 'concept'>('visual')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [pillar, setPillar] = useState('')
  const [saving, setSaving] = useState(false)

  function toggleTag(tag: string) {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!description.trim()) return
    setSaving(true)
    try {
      await createReference({
        type,
        url: url.trim() || undefined,
        description: description.trim(),
        tags,
        pillar: pillar || undefined,
      })
      toast.success('Referência criada')
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova Referência</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Tipo</label>
            <div className="flex gap-2">
              {(['visual', 'copy', 'concept'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                    type === t ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {t === 'visual' ? 'Visual' : t === 'copy' ? 'Copy' : 'Conceito'}
                </button>
              ))}
            </div>
          </div>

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
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    tags.includes(tag)
                      ? 'bg-primary/20 text-primary'
                      : 'bg-secondary text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Pillar */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Pilar (opcional)</label>
            <select
              value={pillar}
              onChange={e => setPillar(e.target.value)}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
              onClick={onClose}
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
