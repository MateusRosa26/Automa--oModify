'use client'

import { useState } from 'react'
import { X, Plus, Trash2 } from 'lucide-react'
import { createIdea } from '@/app/actions/ideas'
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
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar ideia')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="text-base font-semibold text-gray-900">Nova ideia</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: Campanha de verão com influencers"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Descreva a ideia com detalhes…"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Origem</label>
            <select
              value={origin}
              onChange={e => setOrigin(e.target.value as IdeaOrigin)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="team">Equipe</option>
              <option value="ai_assisted">IA assistida</option>
              <option value="ai_generated">IA gerada</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Referências</label>
            {references.length > 0 && (
              <div className="space-y-1 mb-3">
                {references.map((ref, i) => (
                  <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="flex-1 text-xs text-gray-700 truncate">
                      {ref.label ?? ref.url}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeReference(i)}
                      className="text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="url"
                value={refUrl}
                onChange={e => setRefUrl(e.target.value)}
                placeholder="URL da referência"
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                value={refLabel}
                onChange={e => setRefLabel(e.target.value)}
                placeholder="Rótulo (opcional)"
                className="w-28 border border-gray-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={addReference}
                disabled={!refUrl.trim()}
                className="text-blue-600 hover:text-blue-800 disabled:opacity-40"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2 rounded-lg disabled:opacity-50"
            >
              {loading ? 'Criando…' : 'Criar ideia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
