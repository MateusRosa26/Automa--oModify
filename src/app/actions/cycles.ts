'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { ContentCycleRow, CycleStatus } from '@/types/database'

export async function createCycle(data: {
  cycleStart: string
  cycleEnd: string
  goalId: string | null
}): Promise<string> {
  const supabase = await createClient()

  const { data: cycle, error } = await supabase.from('content_cycles').insert({
    cycle_start: data.cycleStart,
    cycle_end: data.cycleEnd,
    goal_id: data.goalId,
    status: 'running',
  }).select('id').single()

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/content')
  return (cycle as { id: string }).id
}

export async function updateCycleStatus(cycleId: string, status: CycleStatus, agentOutputs?: Record<string, unknown>) {
  const supabase = await createClient()

  const updateData: Record<string, unknown> = { status }
  if (agentOutputs) updateData.agent_outputs = agentOutputs

  const { error } = await supabase
    .from('content_cycles')
    .update(updateData)
    .eq('id', cycleId)

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/content')
}

export async function getCycles(limit = 10): Promise<ContentCycleRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('content_cycles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw new Error(error.message)
  return (data as ContentCycleRow[]) ?? []
}
