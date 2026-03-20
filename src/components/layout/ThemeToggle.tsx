'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function ThemeToggle() {
  const [dark, setDark] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('modify-theme')
    const isDark = stored ? stored === 'dark' : true
    setDark(isDark)
    document.documentElement.classList.toggle('dark', isDark)
  }, [])

  function toggle() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('modify-theme', next ? 'dark' : 'light')
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            onClick={toggle}
            className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          />
        }
      >
        {dark ? (
          <Sun className="h-4 w-4 shrink-0" />
        ) : (
          <Moon className="h-4 w-4 shrink-0" />
        )}
        <span className="truncate opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
          {dark ? 'Modo claro' : 'Modo escuro'}
        </span>
      </TooltipTrigger>
      <TooltipContent side="right" className="group-hover/sidebar:hidden">
        {dark ? 'Modo claro' : 'Modo escuro'}
      </TooltipContent>
    </Tooltip>
  )
}
