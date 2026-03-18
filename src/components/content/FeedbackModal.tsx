'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { submitFeedback } from '@/app/actions/agent-feedback'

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
      await submitFeedback({
        entityType,
        entityId,
        feedbackType: selected,
        feedbackNotes: notes,
      })
      await onSubmit(selected, notes)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">
            Reprovar {entityType === 'idea' ? 'ideia' : 'imagem'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-2">Motivo (selecione um ou mais)</p>
            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_OPTIONS.map(option => (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleOption(option)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    selected.includes(option)
                      ? 'bg-red-100 border-red-300 text-red-700'
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Detalhes (opcional)</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Descreva o que precisa mudar…"
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || (selected.length === 0 && !notes.trim())}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {submitting ? 'Enviando…' : 'Reprovar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
