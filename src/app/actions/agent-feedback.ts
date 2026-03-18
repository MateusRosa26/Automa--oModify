'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function submitFeedback(data: {
  entityType: 'idea' | 'image'
  entityId: string
  feedbackType: string[]
  feedbackNotes: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('agent_feedback').insert({
    entity_type: data.entityType,
    entity_id: data.entityId,
    feedback_type: data.feedbackType,
    feedback_notes: data.feedbackNotes || null,
    reviewed_by: user.id,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/content')
}
