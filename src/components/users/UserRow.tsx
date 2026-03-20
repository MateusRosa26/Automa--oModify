'use client'

import { useState } from 'react'
import type { UserRow as UserRowType, UserRole } from '@/types/database'
import { updateUserRole, updateUserWhatsapp } from '@/app/actions/users'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  operator: 'Operador',
  supervisor: 'Supervisor',
}

const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-red-500/20 text-red-400',
  operator: 'bg-blue-500/20 text-blue-400',
  supervisor: 'bg-secondary text-muted-foreground',
}

interface UserRowProps {
  user: UserRowType
  isCurrentUser: boolean
  canEditRoles: boolean
}

export function UserRow({ user, isCurrentUser, canEditRoles }: UserRowProps) {
  const [editingRole, setEditingRole] = useState(false)
  const [editingWhatsapp, setEditingWhatsapp] = useState(false)
  const [newRole, setNewRole] = useState<UserRole>(user.role)
  const [newWhatsapp, setNewWhatsapp] = useState(user.whatsapp ?? '')
  const [savingRole, setSavingRole] = useState(false)
  const [savingWhatsapp, setSavingWhatsapp] = useState(false)

  async function handleSaveRole() {
    setSavingRole(true)
    try {
      await updateUserRole(user.id, newRole)
      setEditingRole(false)
      toast.success('Papel atualizado')
    } finally {
      setSavingRole(false)
    }
  }

  async function handleSaveWhatsapp() {
    setSavingWhatsapp(true)
    try {
      await updateUserWhatsapp(user.id, newWhatsapp)
      setEditingWhatsapp(false)
      toast.success('WhatsApp atualizado')
    } finally {
      setSavingWhatsapp(false)
    }
  }

  return (
    <tr className="border-b border-border hover:bg-secondary">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-primary">{user.name.charAt(0).toUpperCase()}</span>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              {user.name}
              {isCurrentUser && <span className="ml-1.5 text-xs text-muted-foreground">(você)</span>}
            </p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
      </td>

      <td className="py-3 px-4">
        {editingRole && canEditRoles ? (
          <div className="flex items-center gap-2">
            <select
              value={newRole}
              onChange={e => setNewRole(e.target.value as UserRole)}
              className="text-sm rounded-lg border border-input bg-transparent px-2 py-1 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="admin">Admin</option>
              <option value="operator">Operador</option>
              <option value="supervisor">Supervisor</option>
            </select>
            <Button
              size="xs"
              onClick={handleSaveRole}
              disabled={savingRole}
            >
              {savingRole ? '...' : 'Salvar'}
            </Button>
            <button
              onClick={() => { setEditingRole(false); setNewRole(user.role) }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ROLE_COLORS[user.role]}`}>
              {ROLE_LABELS[user.role]}
            </span>
            {canEditRoles && !isCurrentUser && (
              <button
                onClick={() => setEditingRole(true)}
                className="text-xs text-primary hover:underline"
              >
                Editar
              </button>
            )}
          </div>
        )}
      </td>

      <td className="py-3 px-4">
        {editingWhatsapp ? (
          <div className="flex items-center gap-2">
            <Input
              value={newWhatsapp}
              onChange={e => setNewWhatsapp(e.target.value)}
              placeholder="+55 11 99999-9999"
              className="w-40"
            />
            <Button
              size="xs"
              onClick={handleSaveWhatsapp}
              disabled={savingWhatsapp}
            >
              {savingWhatsapp ? '...' : 'Salvar'}
            </Button>
            <button
              onClick={() => { setEditingWhatsapp(false); setNewWhatsapp(user.whatsapp ?? '') }}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm text-foreground">{user.whatsapp ?? '—'}</span>
            <button
              onClick={() => setEditingWhatsapp(true)}
              className="text-xs text-primary hover:underline"
            >
              Editar
            </button>
          </div>
        )}
      </td>
    </tr>
  )
}
