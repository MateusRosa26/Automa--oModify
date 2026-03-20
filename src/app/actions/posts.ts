'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { PostStatus, SyncSource } from '@/types/database'

export async function createPost(formData: {
  title: string
  platforms: string[]
  scheduledAt: string | null
  assignedTo: string | null
  creativeUrl: string | null
  status: PostStatus
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: post, error } = await supabase.from('posts').insert({
    title: formData.title,
    platforms: formData.platforms,
    scheduled_at: formData.scheduledAt ? new Date(formData.scheduledAt).toISOString() : null,
    assigned_to: formData.assignedTo,
    creative_url: formData.creativeUrl,
    status: formData.status,
    sync_source: 'dashboard',
    created_by: user.id,
  }).select('id').single()

  if (error) throw new Error(error.message)

  if (post) {
    await supabase.from('audit_log').insert({
      user_id: user.id,
      action: 'created post',
      entity_type: 'posts',
      entity_id: (post as { id: string }).id,
    })
  }

  revalidatePath('/dashboard/calendar')
}

export async function updatePostStatus(postId: string, status: PostStatus) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Validate status transition
  const STATUS_ORDER: PostStatus[] = ['idea', 'draft', 'approved', 'published']
  const { data: post } = await supabase.from('posts').select('status').eq('id', postId).single()
  if (!post) throw new Error('Post não encontrado.')

  const currentIndex = STATUS_ORDER.indexOf(post.status as PostStatus)
  const nextIndex = STATUS_ORDER.indexOf(status)
  if (nextIndex !== currentIndex + 1) {
    throw new Error(`Transição inválida: ${post.status} → ${status}`)
  }

  const { error } = await supabase
    .from('posts')
    .update({ status, sync_source: 'dashboard' })
    .eq('id', postId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `status changed to ${status}`,
    entity_type: 'posts',
    entity_id: postId,
  })

  revalidatePath('/dashboard/calendar')
}

export async function saveInstagramLink(postId: string, instagramUrl: string) {
  const supabase = await createClient()
  // Extract shortcode from URL: instagram.com/p/ABC123/ or instagram.com/reel/ABC123/
  const match = instagramUrl.match(/\/(p|reel)\/([A-Za-z0-9_-]+)/)
  const shortcode = match?.[2] ?? instagramUrl
  await supabase.from('posts').update({ instagram_post_id: shortcode }).eq('id', postId)
  revalidatePath('/dashboard/content')
}

export async function updatePost(
  postId: string,
  data: {
    title?: string
    platforms?: string[]
    status?: PostStatus
    scheduled_at?: string | null
    assigned_to?: string | null
    creative_url?: string | null
  }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('posts').update({
    ...data,
    sync_source: 'dashboard' as SyncSource,
  }).eq('id', postId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: 'updated post',
    entity_type: 'posts',
    entity_id: postId,
  })

  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard')
}

export async function deletePost(postId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('posts').delete().eq('id', postId)
  if (error) throw new Error(error.message)

  revalidatePath('/dashboard/calendar')
}
