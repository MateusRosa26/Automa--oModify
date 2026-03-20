import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ReferencesClient } from '@/components/references/ReferencesClient'
import type { UserRow, InspirationReferenceRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function ReferencesPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: refsData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('inspiration_references').select('*').order('created_at', { ascending: false }),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  return <ReferencesClient references={(refsData as InspirationReferenceRow[]) ?? []} canEdit={canEdit} />
}
