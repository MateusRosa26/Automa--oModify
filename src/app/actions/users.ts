'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { UserRole, AuditLogRow } from '@/types/database'

export async function updateUserRole(targetUserId: string, role: UserRole) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Only admins can change roles
  const { data: callerData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if ((callerData as { role: string } | null)?.role !== 'admin') {
    throw new Error('Only admins can change user roles')
  }

  const { error } = await supabase
    .from('users')
    .update({ role })
    .eq('id', targetUserId)

  if (error) throw new Error(error.message)

  await supabase.from('audit_log').insert({
    user_id: user.id,
    action: `changed role to ${role}`,
    entity_type: 'users',
    entity_id: targetUserId,
  })

  revalidatePath('/dashboard/users')
}

export async function updateUserWhatsapp(targetUserId: string, whatsapp: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Users can update their own WhatsApp; admins can update anyone's
  const { data: callerData } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAdmin = (callerData as { role: string } | null)?.role === 'admin'
  if (targetUserId !== user.id && !isAdmin) {
    throw new Error('You can only update your own WhatsApp number')
  }

  const { error } = await supabase
    .from('users')
    .update({ whatsapp: whatsapp || null })
    .eq('id', targetUserId)

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/users')
}

const AUDIT_PAGE_SIZE = 20

export async function getAuditLogPaginated(offset: number = 0): Promise<{
  logs: AuditLogRow[]
  total: number
}> {
  const supabase = await createClient()

  const { count } = await supabase
    .from('audit_log')
    .select('*', { count: 'exact', head: true })

  const { data } = await supabase
    .from('audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + AUDIT_PAGE_SIZE - 1)

  return {
    logs: (data as AuditLogRow[]) ?? [],
    total: count ?? 0,
  }
}
