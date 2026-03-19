'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export interface PostPerformanceData {
  post_id?: string
  idea_id: string
  published_at: string
  likes: number
  comments: number
  saves: number
  shares: number
  reach: number
  impressions: number
  engagement_rate: number
  link_clicks: number
  profile_visits: number
  follows_from_post: number
  notes?: string
}

export async function upsertPostPerformance(data: PostPerformanceData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: existing } = await supabase
    .from('post_performance')
    .select('id')
    .eq('idea_id', data.idea_id)
    .limit(1)
    .single()

  if (existing) {
    await supabase
      .from('post_performance')
      .update(data)
      .eq('id', existing.id)
  } else {
    await supabase
      .from('post_performance')
      .insert(data)
  }

  revalidatePath('/dashboard/content')
}

export async function getPostPerformance(ideaId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('post_performance')
    .select('*')
    .eq('idea_id', ideaId)
    .limit(1)
    .single()
  return data
}
