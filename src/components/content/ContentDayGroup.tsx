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

function ChannelGroup({ channel, ideas, imagesByIdea, canEdit }: { channel: string; ideas: GeneratedIdeaRow[]; imagesByIdea: Record<string, ImageVariationRow[]>; canEdit: boolean }) {
  const recommended = ideas.find(i => i.recommendation_rank === 1)
  const fallbacks = ideas.filter(i => i.recommendation_rank > 1)

  return (
    <div>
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
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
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

export function ContentDayGroup({ date, ideas, imagesByIdea, canEdit }: ContentDayGroupProps) {
  const dateLabel = format(new Date(date + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: ptBR })

  // Group by channel
  const channels = [...new Set(ideas.map(i => i.channel ?? 'instagram'))]
  const hasMultipleChannels = channels.length > 1

  return (
    <div>
      <h2 className="text-sm font-semibold text-foreground mb-3 capitalize">{dateLabel}</h2>

      {hasMultipleChannels ? (
        <div className="space-y-4">
          {channels.sort().map(channel => (
            <ChannelGroup
              key={channel}
              channel={channel}
              ideas={ideas.filter(i => (i.channel ?? 'instagram') === channel)}
              imagesByIdea={imagesByIdea}
              canEdit={canEdit}
            />
          ))}
        </div>
      ) : (
        <ChannelGroup
          channel={channels[0] ?? 'instagram'}
          ideas={ideas}
          imagesByIdea={imagesByIdea}
          canEdit={canEdit}
        />
      )}
    </div>
  )
}
