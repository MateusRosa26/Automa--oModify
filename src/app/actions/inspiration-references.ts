'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { InspirationReferenceRow } from '@/types/database'

export async function getReferences(filters?: { type?: string; active?: boolean }) {
  const supabase = await createClient()
  let query = supabase.from('inspiration_references').select('*').order('created_at', { ascending: false })
  if (filters?.type) query = query.eq('type', filters.type)
  if (filters?.active !== undefined) query = query.eq('active', filters.active)
  const { data } = await query
  return (data as InspirationReferenceRow[]) ?? []
}

export async function createReference(data: {
  type: 'visual' | 'copy' | 'concept'
  url?: string
  description: string
  tags: string[]
  pillar?: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const { error } = await supabase.from('inspiration_references').insert({
    ...data,
    created_by: user.id,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/references')
}

export async function toggleReference(id: string, active: boolean) {
  const supabase = await createClient()
  await supabase.from('inspiration_references').update({ active }).eq('id', id)
  revalidatePath('/dashboard/references')
}

export async function updateReference(id: string, data: {
  description?: string
  url?: string
  tags?: string[]
  pillar?: string
}) {
  const supabase = await createClient()
  await supabase.from('inspiration_references').update(data).eq('id', id)
  revalidatePath('/dashboard/references')
}

export async function deleteReference(id: string) {
  const supabase = await createClient()
  await supabase.from('inspiration_references').delete().eq('id', id)
  revalidatePath('/dashboard/references')
}

const PAGE_SIZE = 20

export async function getReferencesPaginated(offset: number = 0): Promise<{
  references: InspirationReferenceRow[]
  total: number
}> {
  const supabase = await createClient()

  const { count } = await supabase
    .from('inspiration_references')
    .select('*', { count: 'exact', head: true })

  const { data } = await supabase
    .from('inspiration_references')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)

  return {
    references: (data as InspirationReferenceRow[]) ?? [],
    total: count ?? 0,
  }
}
