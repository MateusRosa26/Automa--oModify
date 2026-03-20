'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

const N8N_WEBHOOK_URL = process.env.N8N_REGENERATION_WEBHOOK_URL ?? ''
const N8N_WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET ?? ''

export async function triggerRegeneration(data: {
  action: 'regenerate_copy' | 'regenerate_image' | 'generate_images'
  entityId: string
  feedbackType: string[]
  feedbackNotes: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Check iteration limit
  if (data.action === 'regenerate_copy') {
    const { data: idea } = await supabase
      .from('generated_ideas')
      .select('iteration_count')
      .eq('id', data.entityId)
      .single()
    if (idea && (idea as { iteration_count: number }).iteration_count >= 3) {
      throw new Error('Maximum regeneration limit reached (3)')
    }
  }

  if (data.action === 'regenerate_image') {
    const { data: image } = await supabase
      .from('image_variations')
      .select('iteration_count')
      .eq('id', data.entityId)
      .single()
    if (image && (image as { iteration_count: number }).iteration_count >= 3) {
      throw new Error('Maximum regeneration limit reached (3)')
    }
  }

  // Save feedback
  await supabase.from('agent_feedback').insert({
    entity_type: data.action === 'regenerate_image' ? 'image' : 'idea',
    entity_id: data.entityId,
    feedback_type: data.feedbackType,
    feedback_notes: data.feedbackNotes || null,
    reviewed_by: user.id,
  })

  // Call n8n webhook
  if (!N8N_WEBHOOK_URL) throw new Error('Regeneration webhook URL not configured')

  const response = await fetch(N8N_WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-webhook-secret': N8N_WEBHOOK_SECRET,
    },
    body: JSON.stringify({
      action: data.action,
      entity_id: data.entityId,
      feedback_type: data.feedbackType,
      feedback_notes: data.feedbackNotes,
    }),
  })

  if (!response.ok) throw new Error(`Regeneration webhook failed: ${response.status}`)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `triggered ${data.action}`,
    entity_type: data.action === 'regenerate_image' ? 'image_variations' : 'generated_ideas',
    entity_id: data.entityId,
  })

  revalidatePath('/dashboard/content')
}
