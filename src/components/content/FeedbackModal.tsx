'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { submitFeedback } from '@/app/actions/agent-feedback'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

const FEEDBACK_OPTIONS = [
  'tom errado',
  'imagem fora da paleta',
  'tema não relevante',
  'copy muito longo',
  'ideia já usada',
  'outro',
]

interface FeedbackModalProps {
  entityType: 'idea' | 'image'
  entityId: string
  onSubmit: (reasons: string[], notes: string) => Promise<void>
  onClose: () => void
}

export function FeedbackModal({ entityType, entityId, onSubmit, onClose }: FeedbackModalProps) {
  const [selected, setSelected] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function toggleOption(option: string) {
    setSelected(prev =>
      prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selected.length === 0 && !notes.trim()) return
    setSubmitting(true)
    try {
      // Save feedback log (non-critical — don't block rejection if this fails)
      try {
        await submitFeedback({
          entityType,
          entityId,
          feedbackType: selected,
          feedbackNotes: notes,
        })
      } catch (feedbackErr) {
        // Feedback log failed, but continue with rejection
        console.error('[FeedbackModal] submitFeedback failed:', feedbackErr instanceof Error ? feedbackErr.message : feedbackErr)
      }

      // Actually reject the idea (this is the critical operation)
      await onSubmit(selected, notes)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao reprovar.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Reprovar {entityType === 'idea' ? 'ideia' : 'imagem'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2">Motivo (selecione um ou mais)</p>
            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_OPTIONS.map(option => (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleOption(option)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    selected.includes(option)
                      ? 'bg-red-500/20 border-red-500/40 text-red-400'
                      : 'bg-secondary border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Detalhes (opcional)</label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Descreva o que precisa mudar…"
              rows={3}
              className="text-sm"
            />
          </div>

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
              variant="destructive"
              disabled={submitting || (selected.length === 0 && !notes.trim())}
            >
              {submitting ? 'Enviando…' : 'Reprovar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
