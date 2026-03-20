import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { CalendarView } from '@/components/calendar/CalendarView'
import type { PostRow, UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function CalendarPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: posts }, { data: users }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('posts').select('*').order('scheduled_at', { ascending: true }),
    supabase.from('users').select('id, name').order('name'),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Calendário de posts</h1>
        <p className="text-muted-foreground text-sm mt-1">Planeje e acompanhe suas publicações</p>
      </div>
      <CalendarView
        posts={(posts as PostRow[]) ?? []}
        users={(users as Pick<UserRow, 'id' | 'name'>[]) ?? []}
        canEdit={canEdit}
      />
    </div>
  )
}
