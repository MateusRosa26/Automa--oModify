'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export interface BrandContextData {
  brand_name: string
  tagline: string
  mission: string
  tone_of_voice: string
  visual_identity: string
  target_personas: string
  content_pillars: string
  seasonality: string
  competitors: string
  glossary: string
  extra_notes: string
}

export async function getBrandContext(): Promise<BrandContextData | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('brand_context')
    .select('*')
    .limit(1)
    .single()
  return data as BrandContextData | null
}

export async function updateBrandContext(data: Partial<BrandContextData>) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: existing } = await supabase
    .from('brand_context')
    .select('id')
    .limit(1)
    .single()

  if (existing) {
    await supabase
      .from('brand_context')
      .update({ ...data, updated_by: user.id })
      .eq('id', existing.id)
  } else {
    await supabase
      .from('brand_context')
      .insert({ ...data, updated_by: user.id })
  }

  revalidatePath('/dashboard/brand')
}
