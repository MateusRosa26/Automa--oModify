'use client'

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { updateImageApproval } from '@/app/actions/image-variations'
import { FeedbackModal } from '@/components/content/FeedbackModal'
import type { ImageVariationRow } from '@/types/database'

const APPROVAL_BORDERS: Record<string, string> = {
  pending: 'border-border',
  approved: 'border-green-400 ring-1 ring-green-500/20',
  rejected: 'border-red-500/40 opacity-60',
}

interface ImageVariationGridProps {
  images: ImageVariationRow[]
  canEdit: boolean
}

export function ImageVariationGrid({ images, canEdit }: ImageVariationGridProps) {
  const [feedbackImage, setFeedbackImage] = useState<string | null>(null)

  async function handleApproveImage(imageId: string) {
    await updateImageApproval(imageId, 'approved')
    toast.success('Imagem aprovada')
  }

  async function handleRejectImage(reasons: string[], notes: string) {
    if (!feedbackImage) return
    await updateImageApproval(feedbackImage, 'rejected', reasons, notes)
    setFeedbackImage(null)
    toast.success('Imagem reprovada')
  }

  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-2">Variações de imagem</p>
      <div className="grid grid-cols-3 gap-3">
        {images.map(img => (
          <div key={img.id} className={`border rounded-lg overflow-hidden ${APPROVAL_BORDERS[img.approval_status]}`}>
            <div className="aspect-square bg-secondary relative">
              <img
                src={img.image_url}
                alt={`Variação ${img.variation_number}`}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-1.5 left-1.5 text-xs bg-black/60 text-white px-1.5 py-0.5 rounded">
                #{img.variation_number}
              </span>
            </div>
            {canEdit && img.approval_status === 'pending' && (
              <div className="flex border-t border-border">
                <button
                  onClick={() => handleApproveImage(img.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-green-400 hover:bg-green-500/10"
                >
                  <Check className="w-3 h-3" /> Aprovar
                </button>
                <button
                  onClick={() => setFeedbackImage(img.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-red-400 hover:bg-red-500/10 border-l border-border"
                >
                  <X className="w-3 h-3" /> Reprovar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {feedbackImage && (
        <FeedbackModal
          entityType="image"
          entityId={feedbackImage}
          onSubmit={handleRejectImage}
          onClose={() => setFeedbackImage(null)}
        />
      )}
    </div>
  )
}
