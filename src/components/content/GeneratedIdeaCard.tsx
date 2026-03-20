'use client'

import { useState } from 'react'
import { ChevronDown, Check, X, ArrowUpRight, Star, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { ImageVariationGrid } from '@/components/content/ImageVariationGrid'
import { FeedbackModal } from '@/components/content/FeedbackModal'
import { PostPerformanceForm } from '@/components/content/PostPerformanceForm'
import { InstagramLinkInput } from '@/components/content/InstagramLinkInput'
import { promoteGeneratedIdeaToPost, updateIdeaApproval, deleteGeneratedIdea } from '@/app/actions/generated-ideas'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { GeneratedIdeaRow, ImageVariationRow } from '@/types/database'

const APPROVAL_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400',
  approved: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',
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
  instagram: { label: 'Instagram', className: 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-400' },
  tiktok: { label: 'TikTok', className: 'bg-foreground text-background' },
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
      toast.success('Ideia aprovada e promovida ao calendário')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao aprovar ideia.')
    } finally {
      setPromoting(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Excluir esta ideia permanentemente? As imagens e feedbacks relacionados também serão removidos.')) return
    try {
      await deleteGeneratedIdea(idea.id)
      toast.success('Ideia excluída.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir.')
    }
  }

  async function handleReject(reasons: string[], notes: string) {
    try {
      await updateIdeaApproval(idea.id, 'rejected', reasons, notes)
      setShowFeedback(false)
      toast.success('Ideia reprovada')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao rejeitar ideia.')
    }
  }

  return (
    <div className={`bg-card border rounded-xl shadow-sm ${isRecommended ? 'border-blue-500/40' : 'border-border'}`}>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {isRecommended && <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />}
              <h3 className="text-sm font-semibold text-foreground">{idea.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${APPROVAL_COLORS[idea.approval_status]}`}>
                {APPROVAL_LABELS[idea.approval_status]}
              </span>
              {idea.iteration_count > 0 && (
                <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                  Iteração {idea.iteration_count}
                </span>
              )}
              {idea.format && (
                <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                  {FORMAT_LABELS[idea.format] ?? idea.format}
                </span>
              )}
              {idea.channel && CHANNEL_BADGES[idea.channel] && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CHANNEL_BADGES[idea.channel].className}`}>
                  {CHANNEL_BADGES[idea.channel].label}
                </span>
              )}
              {idea.content_pillar && (
                <span className="text-xs text-purple-700 bg-purple-100 dark:text-purple-400 dark:bg-purple-500/20 px-2 py-0.5 rounded-full">
                  {idea.content_pillar}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">{idea.copy}</p>
          </div>
          <button onClick={() => setExpanded(e => !e)} className="text-muted-foreground hover:text-foreground flex-shrink-0">
            <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {idea.quality_review && (
          <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-700 bg-amber-100 border border-amber-200 dark:text-amber-400 dark:bg-amber-500/20 dark:border-amber-500/30 rounded-lg px-2.5 py-1.5">
            <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Revisor de qualidade sinalizou alertas — veja os detalhes abaixo</span>
          </div>
        )}

        {idea.approval_status === 'rejected' && (idea.rejection_reasons ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {(idea.rejection_reasons ?? []).map((r, i) => (
              <span key={i} className="text-xs bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 px-2 py-0.5 rounded-full">{r}</span>
            ))}
            {idea.rejection_notes && (
              <span className="text-xs text-red-600 dark:text-red-400 italic ml-1 line-clamp-1">— {idea.rejection_notes}</span>
            )}
          </div>
        )}

        {canEdit && idea.approval_status === 'pending' && (
          <div className="flex items-center gap-2 mt-3">
            <Button
              onClick={handleApprove}
              disabled={promoting}
              size="sm"
              className="text-xs bg-green-600 hover:bg-green-700 text-white"
            >
              <Check className="w-3.5 h-3.5" />
              {promoting ? '…' : 'Aprovar e promover'}
            </Button>
            <Button
              onClick={() => setShowFeedback(true)}
              variant="destructive"
              size="sm"
              className="text-xs"
            >
              <X className="w-3.5 h-3.5" />
              Reprovar
            </Button>
          </div>
        )}

        {canEdit && idea.approval_status === 'rejected' && (
          <div className="flex items-center gap-2 mt-3">
            <Button
              onClick={() => setShowFeedback(true)}
              variant="outline"
              size="sm"
              className="text-xs"
            >
              <X className="w-3.5 h-3.5" />
              Reprovar novamente
            </Button>
            <Button
              onClick={handleDelete}
              variant="ghost"
              size="sm"
              className="text-xs text-red-500 hover:text-red-600 hover:bg-red-500/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir
            </Button>
          </div>
        )}

        {idea.approval_status === 'approved' && idea.promoted_post_id && (
          <div className="mt-3">
            <div className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400">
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
        <div className="border-t border-border px-5 py-4 space-y-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Copy completo</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">{idea.copy}</p>
          </div>

          {(idea.hashtags ?? []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(idea.hashtags ?? []).map((h, i) => (
                <span key={i} className="text-xs text-blue-700 bg-blue-100 dark:text-blue-400 dark:bg-blue-500/20 px-2 py-0.5 rounded-full">{h}</span>
              ))}
            </div>
          )}

          {idea.cta && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">CTA</p>
              <p className="text-sm text-foreground">{idea.cta}</p>
            </div>
          )}

          {idea.target_persona && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Persona alvo</p>
              <p className="text-sm text-foreground">{idea.target_persona}</p>
            </div>
          )}

          {idea.quality_review && (
            <div className="bg-amber-100 border border-amber-200 dark:bg-amber-500/20 dark:border-amber-500/30 rounded-lg p-3">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">Alerta do Revisor de Qualidade</p>
              <pre className="text-xs text-amber-700/80 dark:text-amber-400/80 whitespace-pre-wrap">{JSON.stringify(idea.quality_review, null, 2)}</pre>
            </div>
          )}

          {images.length > 0 && (
            <ImageVariationGrid images={images} canEdit={canEdit} />
          )}

          {idea.rejection_notes && (
            <div className="bg-red-100 border border-red-200 dark:bg-red-500/20 dark:border-red-500/30 rounded-lg p-3">
              <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Motivo da reprovação</p>
              <p className="text-sm text-red-700/80 dark:text-red-400/80">{idea.rejection_notes}</p>
              {(idea.rejection_reasons ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {(idea.rejection_reasons ?? []).map((r, i) => (
                    <span key={i} className="text-xs bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 px-2 py-0.5 rounded-full">{r}</span>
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
