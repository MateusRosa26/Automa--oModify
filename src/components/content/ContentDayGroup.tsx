'use client'

import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { GeneratedIdeaCard } from '@/components/content/GeneratedIdeaCard'
import type { GeneratedIdeaRow, ImageVariationRow } from '@/types/database'

interface ContentDayGroupProps {
  date: string
  ideas: GeneratedIdeaRow[]
  imagesByIdea: Record<string, ImageVariationRow[]>
  canEdit: boolean
}

export function ContentDayGroup({ date, ideas, imagesByIdea, canEdit }: ContentDayGroupProps) {
  const dateLabel = format(new Date(date + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: ptBR })
  const recommended = ideas.find(i => i.recommendation_rank === 1)
  const fallbacks = ideas.filter(i => i.recommendation_rank > 1)

  return (
    <div>
      <h2 className="text-sm font-semibold text-gray-700 mb-3 capitalize">{dateLabel}</h2>

      {recommended && (
        <GeneratedIdeaCard
          idea={recommended}
          images={imagesByIdea[recommended.id] ?? []}
          canEdit={canEdit}
          isRecommended
        />
      )}

      {fallbacks.length > 0 && (
        <details className="mt-2">
          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
            +{fallbacks.length} alternativa{fallbacks.length > 1 ? 's' : ''}
          </summary>
          <div className="mt-2 space-y-2">
            {fallbacks.map(idea => (
              <GeneratedIdeaCard
                key={idea.id}
                idea={idea}
                images={imagesByIdea[idea.id] ?? []}
                canEdit={canEdit}
                isRecommended={false}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
