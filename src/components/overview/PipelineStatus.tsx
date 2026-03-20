import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Sparkles } from 'lucide-react'
import type { OverviewData } from '@/app/actions/overview'

export function PipelineStatus({ pipeline }: { pipeline: OverviewData['pipelineStatus'] }) {
  if (pipeline.total === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Sparkles className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-sm font-medium text-foreground">Nenhum ciclo ativo</p>
          <p className="text-xs text-muted-foreground mt-1">Execute o pipeline para gerar conteúdo</p>
        </CardContent>
      </Card>
    )
  }

  const bars = [
    { label: 'Geradas', value: pipeline.generated, color: 'bg-primary', pct: 100 },
    { label: 'Aprovadas', value: pipeline.approved, color: 'bg-green-500', pct: pipeline.total > 0 ? (pipeline.approved / pipeline.total) * 100 : 0 },
    { label: 'Publicadas', value: pipeline.published, color: 'bg-blue-500', pct: pipeline.total > 0 ? (pipeline.published / pipeline.total) * 100 : 0 },
  ]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Pipeline do Ciclo</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-4">
        {bars.map(bar => (
          <div key={bar.label}>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-muted-foreground">{bar.label}</span>
              <span className="text-foreground font-medium">{bar.value}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
              <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
