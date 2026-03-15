import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/Sidebar'
import type { UserRow } from '@/types/database'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = data as UserRow | null
  if (!profile) redirect('/auth/login')

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar userRole={profile.role} userName={profile.name} />
      <main className="flex-1 ml-60 p-8">
        {children}
      </main>
    </div>
  )
}
