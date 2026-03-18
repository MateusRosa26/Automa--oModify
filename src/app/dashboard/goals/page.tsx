import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { GoalsClient } from '@/components/goals/GoalsClient'
import type { MonthlyGoalRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: goalsData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('monthly_goals').select('*').order('month', { ascending: false }),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  return (
    <GoalsClient
      goals={(goalsData as MonthlyGoalRow[]) ?? []}
      canEdit={canEdit}
    />
  )
}
