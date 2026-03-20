'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, Lightbulb, BarChart2, Users, Settings, LogOut, Target, Sparkles, Palette, Bookmark } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { UserRole } from '@/types/database'

const navItems = [
  { href: '/dashboard/calendar', label: 'Calendário', icon: CalendarDays },
  { href: '/dashboard/ideas', label: 'Ideias', icon: Lightbulb },
  { href: '/dashboard/goals', label: 'Metas', icon: Target },
  { href: '/dashboard/content', label: 'Conteúdo IA', icon: Sparkles },
  { href: '/dashboard/brand', label: 'Marca', icon: Palette },
  { href: '/dashboard/references', label: 'Referências', icon: Bookmark },
  { href: '/dashboard/ads', label: 'Meta Ads', icon: BarChart2 },
  { href: '/dashboard/users', label: 'Usuários', icon: Users, roles: ['admin'] as UserRole[] },
  { href: '/dashboard/settings', label: 'Configurações', icon: Settings, roles: ['admin'] as UserRole[] },
]

interface SidebarProps {
  userRole: UserRole
  userName: string
}

export function Sidebar({ userRole, userName }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const visibleItems = navItems.filter(
    item => !item.roles || item.roles.includes(userRole)
  )

  return (
    <aside className="w-60 bg-gray-900 text-white flex flex-col h-screen fixed left-0 top-0">
      <div className="p-5 border-b border-gray-800">
        <h1 className="text-sm font-semibold text-gray-100">Marketing Automation</h1>
        <p className="text-xs text-gray-400 mt-0.5">{userName}</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="p-3 border-t border-gray-800">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>
    </aside>
  )
}
