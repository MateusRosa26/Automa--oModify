import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// TEMPORARY diagnostic endpoint — DELETE after debugging
export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  // 1. Check if table exists
  const { data: tables, error: tableErr } = await supabase
    .from('agent_feedback')
    .select('id')
    .limit(1)

  if (tableErr) {
    return NextResponse.json({
      step: 'table_check',
      error: tableErr.message,
      code: tableErr.code,
      details: tableErr.details,
      hint: tableErr.hint,
    })
  }

  // 2. Check user role
  const { data: profile } = await supabase
    .from('users')
    .select('id, role, name')
    .eq('id', user.id)
    .single()

  // 3. Try a test insert (will rollback if we can't)
  const { error: insertErr } = await supabase.from('agent_feedback').insert({
    entity_type: 'idea',
    entity_id: '00000000-0000-0000-0000-000000000000',
    feedback_type: ['test'],
    feedback_notes: 'DEBUG TEST — safe to delete',
    reviewed_by: user.id,
  })

  // 4. Clean up test row
  if (!insertErr) {
    await supabase.from('agent_feedback').delete()
      .eq('feedback_notes', 'DEBUG TEST — safe to delete')
  }

  return NextResponse.json({
    auth_uid: user.id,
    user_email: user.email,
    profile_role: profile?.role ?? 'NOT FOUND',
    table_exists: !tableErr,
    existing_rows: tables?.length ?? 0,
    insert_test: insertErr ? {
      error: insertErr.message,
      code: insertErr.code,
      details: insertErr.details,
      hint: insertErr.hint,
    } : 'SUCCESS',
  })
}
