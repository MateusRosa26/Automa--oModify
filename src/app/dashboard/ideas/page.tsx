import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { IdeasClient } from '@/components/ideas/IdeasClient'
import type { IdeaRow, IdeaCommentRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function IdeasPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: ideas }, { data: comments }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('ideas').select('*').order('created_at', { ascending: false }),
    supabase
      .from('idea_comments')
      .select('*, user:users(name)')
      .order('created_at', { ascending: true }),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  const commentsByIdea: Record<string, (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]> = {}
  for (const c of (comments ?? []) as (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]) {
    if (!commentsByIdea[c.idea_id]) commentsByIdea[c.idea_id] = []
    commentsByIdea[c.idea_id].push(c)
  }

  return (
    <IdeasClient
      ideas={(ideas as IdeaRow[]) ?? []}
      commentsByIdea={commentsByIdea}
      canEdit={canEdit}
      currentUserId={user.id}
    />
  )
}
