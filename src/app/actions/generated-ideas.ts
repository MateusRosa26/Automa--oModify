'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { GeneratedIdeaRow, ContentApprovalStatus } from '@/types/database'
import { calculateAndSaveDiffs } from '@/app/actions/edit-diffs'

export async function getIdeasByCycle(cycleId: string): Promise<GeneratedIdeaRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('generated_ideas')
    .select('*')
    .eq('cycle_id', cycleId)
    .order('scheduled_date', { ascending: true })
    .order('recommendation_rank', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as GeneratedIdeaRow[]) ?? []
}

export async function updateIdeaApproval(
  ideaId: string,
  status: ContentApprovalStatus,
  rejectionReasons?: string[],
  rejectionNotes?: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const updateData: Record<string, unknown> = { approval_status: status }
  if (status === 'rejected') {
    updateData.rejection_reasons = rejectionReasons ?? []
    updateData.rejection_notes = rejectionNotes ?? null

    // Fetch current iteration_count and increment
    const { data: current } = await supabase
      .from('generated_ideas')
      .select('iteration_count')
      .eq('id', ideaId)
      .single()
    updateData.iteration_count = ((current as { iteration_count: number } | null)?.iteration_count ?? 0) + 1
  }

  const { error } = await supabase
    .from('generated_ideas')
    .update(updateData)
    .eq('id', ideaId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `${status} generated idea`,
    entity_type: 'generated_ideas',
    entity_id: ideaId,
  })

  revalidatePath('/dashboard/content')
}

export async function promoteGeneratedIdeaToPost(ideaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: idea } = await supabase
    .from('generated_ideas')
    .select('title, copy, scheduled_date, format')
    .eq('id', ideaId)
    .single()

  if (!idea) throw new Error('Idea not found')
  const typedIdea = idea as { title: string; copy: string; scheduled_date: string; format: string | null }

  const { data: post, error } = await supabase.from('posts').insert({
    title: typedIdea.title,
    platforms: ['instagram'],
    status: 'draft',
    scheduled_at: typedIdea.scheduled_date ? new Date(typedIdea.scheduled_date).toISOString() : null,
    sync_source: 'dashboard',
    created_by: user.id,
  }).select('id').single()

  if (error) throw new Error(error.message)

  const postId = (post as { id: string }).id

  await supabase
    .from('generated_ideas')
    .update({ approval_status: 'approved', promoted_post_id: postId })
    .eq('id', ideaId)

  // Calculate edit diffs (compares current state vs original_snapshot)
  await calculateAndSaveDiffs(ideaId)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'promoted generated idea to post',
    entity_type: 'posts',
    entity_id: postId,
  })

  revalidatePath('/dashboard/content')
  revalidatePath('/dashboard/calendar')
}

export async function deleteGeneratedIdea(ideaId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Delete related image variations first
  await supabase.from('image_variations').delete().eq('idea_id', ideaId)

  // Delete related feedback
  await supabase.from('agent_feedback').delete().eq('entity_id', ideaId)

  // Delete related edit diffs
  await supabase.from('edit_diffs').delete().eq('idea_id', ideaId)

  // Delete the idea itself
  const { error } = await supabase.from('generated_ideas').delete().eq('id', ideaId)
  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'deleted generated idea',
    entity_type: 'generated_ideas',
    entity_id: ideaId,
  })

  revalidatePath('/dashboard/content')
}
