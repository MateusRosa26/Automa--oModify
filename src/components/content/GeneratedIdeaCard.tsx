'use client'

import { useState } from 'react'
import { ChevronDown, Check, X, ArrowUpRight, Star, AlertTriangle } from 'lucide-react'
import { ImageVariationGrid } from '@/components/content/ImageVariationGrid'
import { FeedbackModal } from '@/components/content/FeedbackModal'
import { PostPerformanceForm } from '@/components/content/PostPerformanceForm'
import { InstagramLinkInput } from '@/components/content/InstagramLinkInput'
import { promoteGeneratedIdeaToPost, updateIdeaApproval } from '@/app/actions/generated-ideas'
import type { GeneratedIdeaRow, ImageVariationRow } from '@/types/database'

const APPROVAL_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

const APPROVAL_LABELS: Record<string, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Reprovado',
}

const FORMAT_LABELS: Record<string, string> = {
  carousel: 'Carrossel',
  collage: 'Colagem',
  single_image: 'Imagem única',
  reel: 'Reel',
}

const CHANNEL_BADGES: Record<string, { label: string; className: string }> = {
  instagram: { label: 'Instagram', className: 'bg-pink-50 text-pink-600' },
  tiktok: { label: 'TikTok', className: 'bg-gray-900 text-white' },
}

interface GeneratedIdeaCardProps {
  idea: GeneratedIdeaRow
  images: ImageVariationRow[]
  canEdit: boolean
  isRecommended: boolean
}

export function GeneratedIdeaCard({ idea, images, canEdit, isRecommended }: GeneratedIdeaCardProps) {
  const [expanded, setExpanded] = useState(isRecommended)
  const [showFeedback, setShowFeedback] = useState(false)
  const [promoting, setPromoting] = useState(false)

  async function handleApprove() {
    if (!canEdit) return
    setPromoting(true)
    try {
      await promoteGeneratedIdeaToPost(idea.id)
    } finally {
      setPromoting(false)
    }
  }

  async function handleReject(reasons: string[], notes: string) {
    await updateIdeaApproval(idea.id, 'rejected', reasons, notes)
    setShowFeedback(false)
  }

  return (
    <div className={`bg-white border rounded-xl shadow-sm ${isRecommended ? 'border-blue-200' : 'border-gray-200'}`}>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isRecommended && <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />}
              <h3 className="text-sm font-semibold text-gray-900">{idea.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${APPROVAL_COLORS[idea.approval_status]}`}>
                {APPROVAL_LABELS[idea.approval_status]}
              </span>
              {idea.format && (
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                  {FORMAT_LABELS[idea.format] ?? idea.format}
                </span>
              )}
              {idea.channel && CHANNEL_BADGES[idea.channel] && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CHANNEL_BADGES[idea.channel].className}`}>
                  {CHANNEL_BADGES[idea.channel].label}
                </span>
              )}
              {idea.content_pillar && (
                <span className="text-xs text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                  {idea.content_pillar}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 mt-1.5 line-clamp-2">{idea.copy}</p>
          </div>
          <button onClick={() => setExpanded(e => !e)} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {idea.quality_review && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Revisor de qualidade sinalizou alertas — veja os detalhes abaixo</span>
          </div>
        )}

        {canEdit && idea.approval_status === 'pending' && (
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={handleApprove}
              disabled={promoting}
              className="text-xs bg-green-600 hover:bg-green-700 text-white px-2.5 py-1 rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {promoting ? '…' : 'Aprovar e promover'}
            </button>
            <button
              onClick={() => setShowFeedback(true)}
              className="text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-2.5 py-1 rounded-lg flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Reprovar
            </button>
          </div>
        )}

        {idea.approval_status === 'approved' && idea.promoted_post_id && (
          <div className="mt-3">
            <div className="flex items-center gap-1.5 text-xs text-green-700">
              <ArrowUpRight className="w-3.5 h-3.5" />
              Promovido para calendário
            </div>
            {canEdit && idea.channel !== 'tiktok' && (
              <InstagramLinkInput postId={idea.promoted_post_id} />
            )}
          </div>
        )}

        {idea.approval_status === 'approved' && canEdit && (
          <div className="mt-3">
            <PostPerformanceForm ideaId={idea.id} />
          </div>
        )}
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 space-y-4">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">Copy completo</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{idea.copy}</p>
          </div>

          {idea.hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {idea.hashtags.map((h, i) => (
                <span key={i} className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{h}</span>
              ))}
            </div>
          )}

          {idea.cta && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">CTA</p>
              <p className="text-sm text-gray-700">{idea.cta}</p>
            </div>
          )}

          {idea.target_persona && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Persona alvo</p>
              <p className="text-sm text-gray-700">{idea.target_persona}</p>
            </div>
          )}

          {idea.quality_review && (
            <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
              <p className="text-xs font-medium text-amber-700 mb-1">Alerta do Revisor de Qualidade</p>
              <pre className="text-xs text-amber-600 whitespace-pre-wrap">{JSON.stringify(idea.quality_review, null, 2)}</pre>
            </div>
          )}

          {images.length > 0 && (
            <ImageVariationGrid images={images} canEdit={canEdit} />
          )}

          {idea.rejection_notes && (
            <div className="bg-red-50 border border-red-100 rounded-lg p-3">
              <p className="text-xs font-medium text-red-700 mb-1">Motivo da reprovação</p>
              <p className="text-sm text-red-600">{idea.rejection_notes}</p>
              {idea.rejection_reasons.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {idea.rejection_reasons.map((r, i) => (
                    <span key={i} className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">{r}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showFeedback && (
        <FeedbackModal
          entityType="idea"
          entityId={idea.id}
          onSubmit={handleReject}
          onClose={() => setShowFeedback(false)}
        />
      )}
    </div>
  )
}
