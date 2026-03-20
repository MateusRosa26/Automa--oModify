'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { IdeaOrigin, IdeaStatus, IdeaReference, IdeaRow, IdeaCommentRow, UserRow } from '@/types/database'

export async function createIdea(formData: {
  title: string
  description: string | null
  origin: IdeaOrigin
  references: IdeaReference[]
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: idea, error } = await supabase.from('ideas').insert({
    title: formData.title,
    description: formData.description,
    origin: formData.origin,
    references: formData.references,
    created_by: user.id,
  }).select('id').single()

  if (error) throw new Error(error.message)

  if (idea) {
    await supabase.from('audit_log').insert({
      user_id: user.id,
      action: 'created idea',
      entity_type: 'ideas',
      entity_id: (idea as { id: string }).id,
    })
  }

  revalidatePath('/dashboard/ideas')
}

export async function updateIdeaStatus(ideaId: string, status: IdeaStatus) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('ideas')
    .update({ status })
    .eq('id', ideaId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `idea status changed to ${status}`,
    entity_type: 'ideas',
    entity_id: ideaId,
  })

  revalidatePath('/dashboard/ideas')
}

export async function addComment(ideaId: string, content: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('idea_comments').insert({
    idea_id: ideaId,
    user_id: user.id,
    content,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/ideas')
}

export async function promoteIdeaToPost(ideaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: idea } = await supabase
    .from('ideas')
    .select('title')
    .eq('id', ideaId)
    .single()

  if (!idea) throw new Error('Idea not found')

  const { data: post, error } = await supabase.from('posts').insert({
    title: (idea as { title: string }).title,
    platforms: [],
    status: 'draft',
    sync_source: 'dashboard',
    created_by: user.id,
  }).select('id').single()

  if (error) throw new Error(error.message)

  if (post) {
    await supabase.from('audit_log').insert({
      user_id: user.id,
      action: `promoted idea to post`,
      entity_type: 'posts',
      entity_id: (post as { id: string }).id,
    })
  }

  revalidatePath('/dashboard/ideas')
  revalidatePath('/dashboard/calendar')
}

export async function deleteIdea(ideaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('ideas').delete().eq('id', ideaId)
  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'deleted idea',
    entity_type: 'ideas',
    entity_id: ideaId,
  })

  revalidatePath('/dashboard/ideas')
}

export async function deleteComment(commentId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Only allow deleting own comments
  const { data: comment } = await supabase.from('idea_comments').select('user_id').eq('id', commentId).single()
  if (!comment || comment.user_id !== user.id) throw new Error('Só é possível excluir seus próprios comentários.')

  const { error } = await supabase.from('idea_comments').delete().eq('id', commentId)
  if (error) throw new Error(error.message)

  revalidatePath('/dashboard/ideas')
}

const PAGE_SIZE = 20

export async function getIdeasPaginated(offset: number = 0): Promise<{
  ideas: IdeaRow[]
  total: number
}> {
  const supabase = await createClient()

  const { count } = await supabase
    .from('ideas')
    .select('*', { count: 'exact', head: true })

  const { data } = await supabase
    .from('ideas')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)

  return {
    ideas: (data as IdeaRow[]) ?? [],
    total: count ?? 0,
  }
}

export async function getCommentsForIdeas(ideaIds: string[]): Promise<Record<string, (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]>> {
  if (ideaIds.length === 0) return {}
  const supabase = await createClient()

  const { data: comments } = await supabase
    .from('idea_comments')
    .select('*, user:users(name)')
    .in('idea_id', ideaIds)
    .order('created_at', { ascending: true })

  const commentsByIdea: Record<string, (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]> = {}
  for (const c of (comments ?? []) as (IdeaCommentRow & { user: Pick<UserRow, 'name'> })[]) {
    if (!commentsByIdea[c.idea_id]) commentsByIdea[c.idea_id] = []
    commentsByIdea[c.idea_id].push(c)
  }
  return commentsByIdea
}
