import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Eye, FileText } from 'lucide-react'

export function QuickActions({ pendingCount }: { pendingCount: number }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button className="w-full justify-start" render={<Link href="/dashboard/calendar" />}>
          <Plus className="h-4 w-4 mr-2" />
          Criar post
        </Button>
        <Button variant="secondary" className="w-full justify-between" render={<Link href="/dashboard/content" />}>
          <span className="flex items-center">
            <Eye className="h-4 w-4 mr-2" />
            Revisar conteúdo
          </span>
          {pendingCount > 0 && (
            <Badge variant="default" className="ml-2">{pendingCount}</Badge>
          )}
        </Button>
        <Button variant="secondary" className="w-full justify-start" render={<Link href="/dashboard/ads" />}>
          <FileText className="h-4 w-4 mr-2" />
          Ver relatório
        </Button>
      </CardContent>
    </Card>
  )
}
