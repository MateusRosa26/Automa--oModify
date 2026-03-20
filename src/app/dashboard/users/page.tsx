import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { UserRow } from '@/components/users/UserRow'
import { AuditLogClient } from '@/components/users/AuditLogClient'
import { getAuditLogPaginated } from '@/app/actions/users'
import type { UserRow as UserRowType } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profileData } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = profileData as UserRowType | null
  if (!profile || profile.role !== 'admin') {
    redirect('/dashboard')
  }

  const [{ data: users }, { logs: auditLogs, total: auditTotal }] = await Promise.all([
    supabase.from('users').select('*').order('name'),
    getAuditLogPaginated(0),
  ])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Usuários</h1>
        <p className="text-muted-foreground text-sm mt-1">Gerencie usuários e permissões</p>
      </div>

      {/* Users table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">
            Membros da equipe ({(users ?? []).length})
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2.5 px-4 text-xs font-medium text-muted-foreground">Usuário</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-muted-foreground">Papel</th>
              <th className="text-left py-2.5 px-4 text-xs font-medium text-muted-foreground">WhatsApp</th>
            </tr>
          </thead>
          <tbody>
            {(users as UserRowType[] ?? []).map(u => (
              <UserRow
                key={u.id}
                user={u}
                isCurrentUser={u.id === user.id}
                canEditRoles={true}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit log */}
      <AuditLogClient initialLogs={auditLogs} totalCount={auditTotal} />
    </div>
  )
}
