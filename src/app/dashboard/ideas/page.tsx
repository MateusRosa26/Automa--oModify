import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { IdeasClient } from '@/components/ideas/IdeasClient'
import { getIdeasPaginated, getCommentsForIdeas } from '@/app/actions/ideas'
import type { UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function IdeasPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { ideas, total }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    getIdeasPaginated(0),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  const commentsByIdea = await getCommentsForIdeas(ideas.map(i => i.id))

  return (
    <IdeasClient
      initialIdeas={ideas}
      initialComments={commentsByIdea}
      totalCount={total}
      canEdit={canEdit}
      currentUserId={user.id}
    />
  )
}
