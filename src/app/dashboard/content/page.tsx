import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ContentReviewClient } from '@/components/content/ContentReviewClient'
import type { ContentCycleRow, GeneratedIdeaRow, ImageVariationRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

async function loadCycleContent(supabase: Awaited<ReturnType<typeof createClient>>, cycles: ContentCycleRow[]) {
  if (cycles.length === 0) return { ideas: [] as GeneratedIdeaRow[], imagesByIdea: {} as Record<string, ImageVariationRow[]> }

  const latestCycleId = cycles[0].id

  const { data: ideasData } = await supabase
    .from('generated_ideas')
    .select('*')
    .eq('cycle_id', latestCycleId)
    .order('scheduled_date', { ascending: true })
    .order('recommendation_rank', { ascending: true })

  const ideas = (ideasData as GeneratedIdeaRow[]) ?? []
  const ideaIds = ideas.map(i => i.id)
  const imagesByIdea: Record<string, ImageVariationRow[]> = {}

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

  return { ideas, imagesByIdea }
}

export default async function ContentPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: cyclesData }, { data: goalsData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('content_cycles').select('*').order('created_at', { ascending: false }).limit(5),
    supabase.from('monthly_goals').select('id, month').order('month', { ascending: false }).limit(12),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false
  const cycles = (cyclesData as ContentCycleRow[]) ?? []

  const { ideas, imagesByIdea } = await loadCycleContent(supabase, cycles)

  return (
    <ContentReviewClient
      cycles={cycles}
      ideas={ideas}
      imagesByIdea={imagesByIdea}
      canEdit={canEdit}
      goals={(goalsData ?? []).map((g: { id: string; month: string }) => ({ id: g.id, month: g.month }))}
    />
  )
}
