'use client'

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { updateImageApproval } from '@/app/actions/image-variations'
import { FeedbackModal } from '@/components/content/FeedbackModal'
import type { ImageVariationRow } from '@/types/database'

const APPROVAL_BORDERS: Record<string, string> = {
  pending: 'border-gray-200',
  approved: 'border-green-400 ring-1 ring-green-100',
  rejected: 'border-red-300 opacity-60',
}

interface ImageVariationGridProps {
  images: ImageVariationRow[]
  canEdit: boolean
}

export function ImageVariationGrid({ images, canEdit }: ImageVariationGridProps) {
  const [feedbackImage, setFeedbackImage] = useState<string | null>(null)

  async function handleApproveImage(imageId: string) {
    await updateImageApproval(imageId, 'approved')
  }

  async function handleRejectImage(reasons: string[], notes: string) {
    if (!feedbackImage) return
    await updateImageApproval(feedbackImage, 'rejected', reasons, notes)
    setFeedbackImage(null)
  }

  return (
    <div>
      <p className="text-xs font-medium text-gray-500 mb-2">Variações de imagem</p>
      <div className="grid grid-cols-3 gap-3">
        {images.map(img => (
          <div key={img.id} className={`border rounded-lg overflow-hidden ${APPROVAL_BORDERS[img.approval_status]}`}>
            <div className="aspect-square bg-gray-100 relative">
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
              <div className="flex border-t border-gray-100">
                <button
                  onClick={() => handleApproveImage(img.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-green-700 hover:bg-green-50"
                >
                  <Check className="w-3 h-3" /> Aprovar
                </button>
                <button
                  onClick={() => setFeedbackImage(img.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-red-700 hover:bg-red-50 border-l border-gray-100"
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
