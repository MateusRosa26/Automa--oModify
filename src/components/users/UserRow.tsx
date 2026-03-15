'use client'

import { useState } from 'react'
import type { UserRow as UserRowType, UserRole } from '@/types/database'
import { updateUserRole, updateUserWhatsapp } from '@/app/actions/users'

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  operator: 'Operador',
  supervisor: 'Supervisor',
}

const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-red-100 text-red-700',
  operator: 'bg-blue-100 text-blue-700',
  supervisor: 'bg-gray-100 text-gray-600',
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
    } finally {
      setSavingRole(false)
    }
  }

  async function handleSaveWhatsapp() {
    setSavingWhatsapp(true)
    try {
      await updateUserWhatsapp(user.id, newWhatsapp)
      setEditingWhatsapp(false)
    } finally {
      setSavingWhatsapp(false)
    }
  }

  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-blue-600">{user.name.charAt(0).toUpperCase()}</span>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              {user.name}
              {isCurrentUser && <span className="ml-1.5 text-xs text-gray-400">(você)</span>}
            </p>
            <p className="text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
      </td>

      <td className="py-3 px-4">
        {editingRole && canEditRoles ? (
          <div className="flex items-center gap-2">
            <select
              value={newRole}
              onChange={e => setNewRole(e.target.value as UserRole)}
              className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="admin">Admin</option>
              <option value="operator">Operador</option>
              <option value="supervisor">Supervisor</option>
            </select>
            <button
              onClick={handleSaveRole}
              disabled={savingRole}
              className="text-xs bg-blue-600 text-white px-2 py-1 rounded disabled:opacity-50"
            >
              {savingRole ? '…' : 'Salvar'}
            </button>
            <button
              onClick={() => { setEditingRole(false); setNewRole(user.role) }}
              className="text-xs text-gray-500 hover:text-gray-700"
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
                className="text-xs text-blue-600 hover:underline"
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
            <input
              value={newWhatsapp}
              onChange={e => setNewWhatsapp(e.target.value)}
              placeholder="+55 11 99999-9999"
              className="text-sm border border-gray-300 rounded-lg px-2 py-1 w-40 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSaveWhatsapp}
              disabled={savingWhatsapp}
              className="text-xs bg-blue-600 text-white px-2 py-1 rounded disabled:opacity-50"
            >
              {savingWhatsapp ? '…' : 'Salvar'}
            </button>
            <button
              onClick={() => { setEditingWhatsapp(false); setNewWhatsapp(user.whatsapp ?? '') }}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-700">{user.whatsapp ?? '—'}</span>
            <button
              onClick={() => setEditingWhatsapp(true)}
              className="text-xs text-blue-600 hover:underline"
            >
              Editar
            </button>
          </div>
        )}
      </td>
    </tr>
  )
}
