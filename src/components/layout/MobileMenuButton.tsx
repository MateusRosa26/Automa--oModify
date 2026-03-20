'use client'

import { useState } from 'react'
import { Menu } from 'lucide-react'
import { IconRailSidebar } from './IconRailSidebar'
import type { UserRole } from '@/types/database'

interface MobileMenuButtonProps {
  userRole: UserRole
  userName: string
}

export function MobileMenuButton({ userRole, userName }: MobileMenuButtonProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-3 left-3 z-30 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card shadow-sm md:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5 text-foreground" />
      </button>
      <IconRailSidebar
        userRole={userRole}
        userName={userName}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
    </>
  )
}
