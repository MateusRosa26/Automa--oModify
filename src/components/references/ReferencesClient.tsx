'use client'

import { useState } from 'react'
import { Plus, Eye, EyeOff, Trash2 } from 'lucide-react'
import { toggleReference, deleteReference } from '@/app/actions/inspiration-references'
import { CreateReferenceModal } from './CreateReferenceModal'
import type { InspirationReferenceRow } from '@/types/database'

const TYPE_LABELS: Record<string, string> = {
  visual: 'Visual',
  copy: 'Copy',
  concept: 'Conceito',
}

const TYPE_COLORS: Record<string, string> = {
  visual: 'bg-purple-100 text-purple-700',
  copy: 'bg-blue-100 text-blue-700',
  concept: 'bg-amber-100 text-amber-700',
}

interface ReferencesClientProps {
  references: InspirationReferenceRow[]
  canEdit: boolean
}

export function ReferencesClient({ references, canEdit }: ReferencesClientProps) {
  const [filterType, setFilterType] = useState<string>('all')
  const [showModal, setShowModal] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const filtered = filterType === 'all'
    ? references
    : references.filter(r => r.type === filterType)

  async function handleToggle(id: string, active: boolean) {
    setToggling(id)
    await toggleReference(id, !active)
    setToggling(null)
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir esta referência?')) return
    setDeleting(id)
    await deleteReference(id)
    setDeleting(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Referências</h1>
          <p className="text-sm text-gray-500 mt-1">Banco de inspirações visuais, de copy e conceituais para os agentes de IA</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Adicionar referência
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {['all', 'visual', 'copy', 'concept'].map(type => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterType === type
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {type === 'all' ? 'Todas' : TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg">Nenhuma referência ainda</p>
          <p className="text-sm mt-1">Adicione inspirações para melhorar o conteúdo gerado pelos agentes</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(ref => (
            <div
              key={ref.id}
              className={`border rounded-lg p-4 ${ref.active ? 'bg-white' : 'bg-gray-50 opacity-60'}`}
            >
              {/* Type badge */}
              <div className="flex items-center justify-between mb-3">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[ref.type]}`}>
                  {TYPE_LABELS[ref.type]}
                </span>
                {ref.pillar && (
                  <span className="text-xs text-gray-400">{ref.pillar}</span>
                )}
              </div>

              {/* URL thumbnail */}
              {ref.url && (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-500 hover:underline block mb-2 truncate"
                >
                  {ref.url}
                </a>
              )}

              {/* Description */}
              <p className="text-sm text-gray-700 mb-3">{ref.description}</p>

              {/* Tags */}
              {ref.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {ref.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Actions */}
              {canEdit && (
                <div className="flex gap-2 pt-2 border-t">
                  <button
                    onClick={() => handleToggle(ref.id, ref.active)}
                    disabled={toggling === ref.id}
                    className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
                  >
                    {ref.active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {ref.active ? 'Desativar' : 'Ativar'}
                  </button>
                  <button
                    onClick={() => handleDelete(ref.id)}
                    disabled={deleting === ref.id}
                    className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3 h-3" />
                    Excluir
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <CreateReferenceModal onClose={() => setShowModal(false)} />
      )}
    </div>
  )
}
