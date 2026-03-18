'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { ImageVariationRow, ContentApprovalStatus } from '@/types/database'

export async function getImageVariations(ideaId: string): Promise<ImageVariationRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('image_variations')
    .select('*')
    .eq('idea_id', ideaId)
    .order('variation_number', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as ImageVariationRow[]) ?? []
}

export async function updateImageApproval(
  imageId: string,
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

    const { data: current } = await supabase
      .from('image_variations')
      .select('iteration_count')
      .eq('id', imageId)
      .single()
    updateData.iteration_count = ((current as { iteration_count: number } | null)?.iteration_count ?? 0) + 1
  }

  const { error } = await supabase
    .from('image_variations')
    .update(updateData)
    .eq('id', imageId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `${status} image variation`,
    entity_type: 'image_variations',
    entity_id: imageId,
  })

  revalidatePath('/dashboard/content')
}
