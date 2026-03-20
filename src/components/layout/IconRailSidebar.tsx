'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, CalendarDays, Lightbulb, Target, Sparkles,
  BarChart2, Bookmark, Palette, Settings, Users, X
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { ThemeToggle } from './ThemeToggle'
import { toast } from 'sonner'
import type { UserRole } from '@/types/database'

const mainNavItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/calendar', label: 'Calendário', icon: CalendarDays },
  { href: '/dashboard/ideas', label: 'Ideias', icon: Lightbulb },
  { href: '/dashboard/goals', label: 'Metas', icon: Target },
  { href: '/dashboard/content', label: 'Conteúdo', icon: Sparkles },
  { href: '/dashboard/ads', label: 'Ads', icon: BarChart2 },
  { href: '/dashboard/references', label: 'Referências', icon: Bookmark },
]

const settingsNavItems = [
  { href: '/dashboard/brand', label: 'Marca', icon: Palette },
  { href: '/dashboard/users', label: 'Usuários', icon: Users, roles: ['admin'] as UserRole[] },
]

interface IconRailSidebarProps {
  userRole: UserRole
  userName: string
  mobileOpen: boolean
  onMobileClose: () => void
}

export function IconRailSidebar({ userRole, userName, mobileOpen, onMobileClose }: IconRailSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    try {
      await supabase.auth.signOut()
      router.push('/auth/login')
    } catch {
      toast.error('Erro ao sair. Tente novamente.')
    }
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href)

  const visibleSettings = settingsNavItems.filter(
    item => !item.roles || item.roles.includes(userRole)
  )

  const initials = userName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <TooltipProvider delay={0}>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={onMobileClose} />
          <aside className="fixed left-0 top-0 z-50 h-screen w-64 flex-col border-r border-border bg-card flex">
            {/* Close button */}
            <button
              onClick={onMobileClose}
              className="absolute top-3 right-3 p-1 rounded-md hover:bg-secondary"
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5 text-muted-foreground" />
            </button>

            {/* Logo */}
            <div className="flex h-14 items-center gap-3 px-3.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                M
              </div>
              <span className="truncate text-sm font-semibold text-foreground">
                Modify
              </span>
            </div>

            {/* Main nav */}
            <nav className="flex-1 space-y-1 px-2 py-3">
              {mainNavItems.map(({ href, label, icon: Icon, exact }) => {
                const active = isActive(href, exact)
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onMobileClose}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                      active
                        ? 'bg-secondary text-foreground border-l-[3px] border-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                )
              })}
            </nav>

            <Separator className="mx-2" />

            {/* Settings nav */}
            <nav className="space-y-1 px-2 py-3">
              {visibleSettings.map(({ href, label, icon: Icon }) => {
                const active = isActive(href)
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onMobileClose}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                      active
                        ? 'bg-secondary text-foreground border-l-[3px] border-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                )
              })}
            </nav>

            {/* Theme toggle + logout */}
            <div className="border-t border-border p-2 space-y-1">
              <ThemeToggle />
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Avatar className="h-6 w-6 shrink-0">
                  <AvatarFallback className="bg-primary/20 text-primary text-[10px]">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">Sair</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <aside className="group/sidebar fixed left-0 top-0 z-40 hidden h-screen w-14 flex-col border-r border-border bg-card transition-all duration-200 ease-in-out hover:w-56 md:flex">
        {/* Logo */}
        <div className="flex h-14 items-center gap-3 px-3.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
            M
          </div>
          <span className="truncate text-sm font-semibold text-foreground opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
            Modify
          </span>
        </div>

        {/* Main nav */}
        <nav className="flex-1 space-y-1 px-2 py-3">
          {mainNavItems.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact)
            return (
              <Tooltip key={href}>
                <TooltipTrigger
                  render={
                    <Link
                      href={href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                        active
                          ? 'bg-secondary text-foreground border-l-[3px] border-primary'
                          : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                      )}
                    />
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                    {label}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right" className="group-hover/sidebar:hidden">
                  {label}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </nav>

        <Separator className="mx-2" />

        {/* Settings nav */}
        <nav className="space-y-1 px-2 py-3">
          {visibleSettings.map(({ href, label, icon: Icon }) => {
            const active = isActive(href)
            return (
              <Tooltip key={href}>
                <TooltipTrigger
                  render={
                    <Link
                      href={href}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
                        active
                          ? 'bg-secondary text-foreground border-l-[3px] border-primary'
                          : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                      )}
                    />
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                    {label}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right" className="group-hover/sidebar:hidden">
                  {label}
                </TooltipContent>
              </Tooltip>
            )
          })}
        </nav>

        {/* Theme toggle + logout */}
        <div className="border-t border-border p-2 space-y-1">
          <ThemeToggle />
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                />
              }
            >
              <Avatar className="h-6 w-6 shrink-0">
                <AvatarFallback className="bg-primary/20 text-primary text-[10px]">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                Sair
              </span>
            </TooltipTrigger>
            <TooltipContent side="right" className="group-hover/sidebar:hidden">
              Sair ({userName})
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  )
}
