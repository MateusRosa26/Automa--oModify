import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarX2 } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Post {
  id: string
  title: string
  scheduled_at: string
  status: string
}

export function UpcomingPosts({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <CalendarX2 className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Nenhum post agendado</p>
          <p className="text-xs text-muted-foreground mt-1">Crie um post no calendário para começar</p>
          <Button variant="outline" size="sm" className="mt-3" render={<Link href="/dashboard/calendar" />}>
            Ir para calendário
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Próximos Posts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {posts.map(post => (
          <div key={post.id} className="flex items-center gap-3">
            <div className="h-8 w-8 shrink-0 rounded-md bg-secondary" />
            <div className="min-w-0">
              <p className="text-sm text-foreground truncate">{post.title || 'Sem título'}</p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(post.scheduled_at), "EEE · HH'h'", { locale: ptBR })}
              </p>
            </div>
          </div>
        ))}
        <Button variant="ghost" size="sm" className="w-full text-muted-foreground" render={<Link href="/dashboard/calendar" />}>
          Ver calendário
        </Button>
      </CardContent>
    </Card>
  )
}
