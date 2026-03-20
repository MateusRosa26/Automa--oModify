'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Check } from 'lucide-react'
import type { OverviewData } from '@/app/actions/overview'

const steps = [
  { key: 'hasBrand' as const, label: 'Configurar marca', href: '/dashboard/brand' },
  { key: null, label: 'Conectar Instagram', href: '#', disabled: true },
  { key: 'hasGoals' as const, label: 'Definir metas do mês', href: '/dashboard/goals' },
  { key: 'hasPosts' as const, label: 'Criar primeiro post', href: '/dashboard/calendar' },
  { key: 'hasCycle' as const, label: 'Executar primeiro pipeline', href: '/dashboard/content' },
]

export function OnboardingChecklist({ onboarding, userId }: { onboarding: OverviewData['onboarding']; userId: string }) {
  const [dismissed, setDismissed] = useState(false)

  const activeSteps = steps.filter(s => s.key !== null)
  const completed = activeSteps.filter(s => s.key && onboarding[s.key]).length
  const total = activeSteps.length
  const allDone = completed === total

  useEffect(() => {
    const stored = localStorage.getItem(`modify-onboarding-${userId}`)
    if (stored === 'dismissed') setDismissed(true)
  }, [userId])

  useEffect(() => {
    if (allDone) {
      localStorage.setItem(`modify-onboarding-${userId}`, 'dismissed')
      setDismissed(true)
    }
  }, [allDone, userId])

  if (dismissed) return null

  return (
    <Card className="border-primary/20 bg-gradient-to-r from-secondary to-card">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-semibold text-foreground">Complete seu setup</p>
            <p className="text-xs text-muted-foreground">{completed} de {total} passos completos</p>
          </div>
          <Progress value={(completed / total) * 100} className="w-24 h-2" />
        </div>
        <div className="space-y-1.5">
          {steps.map(step => {
            const done = step.key ? onboarding[step.key] : false
            const isDisabled = step.disabled
            return (
              <Link
                key={step.label}
                href={step.href}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-secondary"
              >
                <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  done ? 'bg-green-500 border-green-500' : 'border-muted-foreground'
                }`}>
                  {done && <Check className="h-3 w-3 text-white" />}
                </div>
                <span className={done ? 'text-muted-foreground line-through' : isDisabled ? 'text-muted-foreground/50' : 'text-foreground'}>
                  {step.label}{isDisabled && ' (em breve)'}
                </span>
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
