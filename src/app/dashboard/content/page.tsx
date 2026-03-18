import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ContentReviewClient } from '@/components/content/ContentReviewClient'
import type { ContentCycleRow, GeneratedIdeaRow, ImageVariationRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function ContentPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: cyclesData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('content_cycles').select('*').order('created_at', { ascending: false }).limit(5),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false
  const cycles = (cyclesData as ContentCycleRow[]) ?? []

  let ideas: GeneratedIdeaRow[] = []
  let imagesByIdea: Record<string, ImageVariationRow[]> = {}

  if (cycles.length > 0) {
    const latestCycleId = cycles[0].id
    const ideaIds: string[] = []

    const { data: ideasData } = await supabase
      .from('generated_ideas')
      .select('*')
      .eq('cycle_id', latestCycleId)
      .order('scheduled_date', { ascending: true })
      .order('recommendation_rank', { ascending: true })

    ideas = (ideasData as GeneratedIdeaRow[]) ?? []
    for (const idea of ideas) ideaIds.push(idea.id)

    if (ideaIds.length > 0) {
      const { data: imagesData } = await supabase
        .from('image_variations')
        .select('*')
        .in('idea_id', ideaIds)
        .order('variation_number', { ascending: true })

      for (const img of (imagesData as ImageVariationRow[]) ?? []) {
        if (!imagesByIdea[img.idea_id]) imagesByIdea[img.idea_id] = []
        imagesByIdea[img.idea_id].push(img)
      }
    }
  }

  return (
    <ContentReviewClient
      cycles={cycles}
      ideas={ideas}
      imagesByIdea={imagesByIdea}
      canEdit={canEdit}
    />
  )
}
