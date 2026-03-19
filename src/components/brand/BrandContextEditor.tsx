'use client'

import { useState } from 'react'
import { Save, Check } from 'lucide-react'
import { updateBrandContext } from '@/app/actions/brand-context'

interface BrandField {
  key: string
  label: string
  description: string
  rows: number
}

const FIELDS: BrandField[] = [
  { key: 'brand_name', label: 'Nome da Marca', description: 'Nome oficial da marca', rows: 1 },
  { key: 'tagline', label: 'Tagline', description: 'Frase principal da marca', rows: 1 },
  { key: 'mission', label: 'Missão e Propósito', description: 'O que a marca faz, por que existe, qual problema resolve', rows: 4 },
  { key: 'tone_of_voice', label: 'Tom de Voz', description: 'Como a marca se comunica — o que fazer e o que nunca fazer', rows: 4 },
  { key: 'visual_identity', label: 'Identidade Visual', description: 'Paleta de cores (hex), estética, referências visuais, cenários preferenciais', rows: 5 },
  { key: 'target_personas', label: 'Personas', description: 'Perfil detalhado de cada persona — idade, renda, profissão, interesses, dores', rows: 6 },
  { key: 'content_pillars', label: 'Pilares de Conteúdo', description: 'Os temas-âncora que guiam toda a criação de conteúdo', rows: 4 },
  { key: 'seasonality', label: 'Sazonalidade', description: 'Datas importantes, estações, eventos relevantes por mês', rows: 4 },
  { key: 'competitors', label: 'Concorrentes', description: 'Quem são e como a marca se diferencia de cada um', rows: 3 },
  { key: 'glossary', label: 'Glossário', description: 'Termos específicos da marca e seus significados', rows: 3 },
  { key: 'extra_notes', label: 'Notas Adicionais', description: 'Informações extras que os agentes devem saber (canais, integrações, modelo de negócio)', rows: 3 },
]

interface BrandContextEditorProps {
  initialData: Record<string, string> | null
  canEdit: boolean
}

export function BrandContextEditor({ initialData, canEdit }: BrandContextEditorProps) {
  const [data, setData] = useState<Record<string, string>>(initialData ?? {})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function handleChange(key: string, value: string) {
    setData(prev => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      await updateBrandContext(data)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contexto da Marca</h1>
          <p className="text-gray-500 text-sm mt-1">
            Estas informações alimentam todos os agentes de IA na geração de conteúdo
          </p>
        </div>
        {canEdit && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 bg-[#C97B4B] hover:bg-[#B56A3A] text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-50 transition-colors"
          >
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? 'Salvando...' : saved ? 'Salvo!' : 'Salvar'}
          </button>
        )}
      </div>

      <div className="space-y-5">
        {FIELDS.map(field => (
          <div key={field.key} className="bg-white rounded-xl border border-gray-100 p-4">
            <label className="block text-sm font-semibold text-gray-800 mb-1">
              {field.label}
            </label>
            <p className="text-xs text-gray-400 mb-2">{field.description}</p>
            {field.rows === 1 ? (
              <input
                type="text"
                value={data[field.key] ?? ''}
                onChange={e => handleChange(field.key, e.target.value)}
                disabled={!canEdit}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C97B4B]/30 focus:border-[#C97B4B] disabled:bg-gray-50"
              />
            ) : (
              <textarea
                value={data[field.key] ?? ''}
                onChange={e => handleChange(field.key, e.target.value)}
                disabled={!canEdit}
                rows={field.rows}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C97B4B]/30 focus:border-[#C97B4B] disabled:bg-gray-50 resize-y"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
