'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { MonthlyGoalRow } from '@/types/database'

export async function upsertMonthlyGoal(formData: {
  month: string
  followers_target: number | null
  reach_target: number | null
  engagement_rate_target: number | null
  post_frequency: number | null
  strategic_context: string | null
  content_priorities: string[]
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Normalize month to first day
  const monthDate = new Date(formData.month)
  const normalizedMonth = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}-01`

  const { data: goal, error } = await supabase.from('monthly_goals').upsert(
    {
      month: normalizedMonth,
      followers_target: formData.followers_target,
      reach_target: formData.reach_target,
      engagement_rate_target: formData.engagement_rate_target,
      post_frequency: formData.post_frequency,
      strategic_context: formData.strategic_context,
      content_priorities: formData.content_priorities,
      created_by: user.id,
    },
    { onConflict: 'month' }
  ).select('id').single()

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `upserted monthly goal for ${normalizedMonth}`,
    entity_type: 'monthly_goals',
    entity_id: (goal as { id: string }).id,
  })

  revalidatePath('/dashboard/goals')
}

export async function getMonthlyGoals(): Promise<MonthlyGoalRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('monthly_goals')
    .select('*')
    .order('month', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as MonthlyGoalRow[]) ?? []
}

export async function getCurrentMonthGoal(): Promise<MonthlyGoalRow | null> {
  const supabase = await createClient()
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

  const { data, error } = await supabase
    .from('monthly_goals')
    .select('*')
    .eq('month', currentMonth)
    .single()

  if (error && error.code !== 'PGRST116') throw new Error(error.message)
  return (data as MonthlyGoalRow | null) ?? null
}
