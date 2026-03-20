import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MobileMenuButton } from '@/components/layout/MobileMenuButton'
import { Toaster } from '@/components/ui/sonner'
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
  const role = profile?.role ?? 'operator'
  const name = profile?.name ?? user.email ?? 'Usuário'

  return (
    <div className="flex min-h-screen bg-background">
      <MobileMenuButton userRole={role} userName={name} />
      <main className="flex-1 p-6 pt-16 md:pt-6 md:ml-14">
        {children}
      </main>
      <Toaster />
    </div>
  )
}
