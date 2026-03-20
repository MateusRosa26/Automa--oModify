import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { UserRow } from '@/components/users/UserRow'
import type { UserRow as UserRowType, AuditLogRow } from '@/types/database'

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

  const [{ data: users }, { data: auditLogs }] = await Promise.all([
    supabase.from('users').select('*').order('name'),
    supabase
      .from('audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50),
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
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Log de auditoria (últimas 50 ações)</h2>
        </div>
        <div className="divide-y divide-border">
          {(auditLogs as AuditLogRow[] ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground px-5 py-8 text-center">Nenhuma ação registrada ainda</p>
          ) : (
            (auditLogs as AuditLogRow[]).map(log => (
              <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="text-sm text-foreground">{log.action}</span>
                  <span className="text-xs text-muted-foreground ml-2">em {log.entity_type}</span>
                </div>
                <time className="text-xs text-muted-foreground flex-shrink-0">
                  {new Date(log.created_at).toLocaleString('pt-BR', {
                    day: '2-digit', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </time>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
