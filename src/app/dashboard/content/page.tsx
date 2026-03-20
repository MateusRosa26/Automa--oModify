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

  // Ensure arrays are never null (DB may return null for text[] columns)
  const safeIdeas = ideas.map(idea => ({
    ...idea,
    rejection_reasons: idea.rejection_reasons ?? [],
    hashtags: idea.hashtags ?? [],
  }))

  return { ideas: safeIdeas, imagesByIdea }
}

export default async function ContentPage() {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/auth/login')

    const [profileResult, cyclesResult, goalsResult] = await Promise.all([
      supabase.from('users').select('*').eq('id', user.id).single(),
      supabase.from('content_cycles').select('*').order('created_at', { ascending: false }).limit(5),
      supabase.from('monthly_goals').select('id, month').order('month', { ascending: false }).limit(12),
    ])

    const profileData = profileResult.data
    const cyclesData = cyclesResult.data
    const goalsData = goalsResult.data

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
  } catch (err) {
    // Log the REAL error on Vercel server logs
    console.error('[ContentPage] RENDER ERROR:', err)
    return (
      <div className="p-8">
        <h1 className="text-xl font-bold text-red-500">Erro ao carregar conteúdo</h1>
        <p className="text-sm text-muted-foreground mt-2">
          {err instanceof Error ? err.message : 'Erro desconhecido'}
        </p>
        <pre className="mt-4 text-xs bg-card p-4 rounded-lg overflow-auto border border-border">
          {err instanceof Error ? err.stack : JSON.stringify(err)}
        </pre>
      </div>
    )
  }
}
