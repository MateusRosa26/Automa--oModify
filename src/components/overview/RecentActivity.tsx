import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Activity {
  id: string
  action: string
  entity_type: string
  user_name: string | null
  created_at: string
}

const actionColors: Record<string, string> = {
  approve: 'bg-green-500',
  reject: 'bg-red-500',
  create: 'bg-primary',
  update: 'bg-blue-500',
  delete: 'bg-red-500',
}

function getActionColor(action: string) {
  for (const [key, color] of Object.entries(actionColors)) {
    if (action.toLowerCase().includes(key)) return color
  }
  return 'bg-muted-foreground'
}

export function RecentActivity({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-sm text-muted-foreground">Nenhuma atividade ainda</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Atividade Recente</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {activities.map(activity => (
          <div key={activity.id} className="flex items-start gap-3">
            <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${getActionColor(activity.action)}`} />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                <span className="text-foreground">{activity.user_name || 'Sistema'}</span>
                {' '}{activity.action} ({activity.entity_type})
              </p>
              <p className="text-xs text-muted-foreground/60">
                {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true, locale: ptBR })}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
