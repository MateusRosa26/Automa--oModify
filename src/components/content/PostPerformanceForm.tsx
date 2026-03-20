'use client'

import { useState } from 'react'
import { BarChart2, Save, Check } from 'lucide-react'
import { toast } from 'sonner'
import { upsertPostPerformance } from '@/app/actions/post-performance'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface PostPerformanceFormProps {
  ideaId: string
  initialData?: Record<string, unknown> | null
}

const FIELDS = [
  { key: 'likes', label: 'Likes', icon: '❤️' },
  { key: 'comments', label: 'Comentários', icon: '💬' },
  { key: 'saves', label: 'Salvamentos', icon: '🔖' },
  { key: 'shares', label: 'Compartilhamentos', icon: '📤' },
  { key: 'reach', label: 'Alcance', icon: '👁️' },
  { key: 'impressions', label: 'Impressões', icon: '📊' },
  { key: 'link_clicks', label: 'Cliques no link', icon: '🔗' },
  { key: 'profile_visits', label: 'Visitas ao perfil', icon: '👤' },
  { key: 'follows_from_post', label: 'Novos seguidores', icon: '➕' },
]

export function PostPerformanceForm({ ideaId, initialData }: PostPerformanceFormProps) {
  const [expanded, setExpanded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [data, setData] = useState<Record<string, number>>(() => {
    const d: Record<string, number> = {}
    for (const f of FIELDS) {
      d[f.key] = (initialData?.[f.key] as number) ?? 0
    }
    return d
  })
  const [notes, setNotes] = useState((initialData?.notes as string) ?? '')
  const [publishedAt, setPublishedAt] = useState(
    (initialData?.published_at as string)?.slice(0, 16) ?? ''
  )

  function handleChange(key: string, value: string) {
    setData(prev => ({ ...prev, [key]: parseInt(value) || 0 }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      const reach = data.reach || 1
      const engagement = ((data.likes + data.comments + data.saves + data.shares) / reach) * 100

      await upsertPostPerformance({
        idea_id: ideaId,
        published_at: publishedAt || new Date().toISOString(),
        likes: data.likes,
        comments: data.comments,
        saves: data.saves,
        shares: data.shares,
        reach: data.reach,
        impressions: data.impressions,
        engagement_rate: Math.round(engagement * 100) / 100,
        link_clicks: data.link_clicks,
        profile_visits: data.profile_visits,
        follows_from_post: data.follows_from_post,
        notes: notes || undefined,
      })
      setSaved(true)
      toast.success('Métricas salvas com sucesso')
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar métricas.')
    } finally {
      setSaving(false)
    }
  }

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-secondary hover:bg-muted px-2.5 py-1.5 rounded-lg transition-colors"
      >
        <BarChart2 className="w-3.5 h-3.5" />
        {initialData ? 'Ver métricas' : 'Adicionar métricas'}
      </button>
    )
  }

  return (
    <div className="bg-background border border-border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <BarChart2 className="w-3.5 h-3.5" />
          Performance do Post
        </h4>
        <button
          onClick={() => setExpanded(false)}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          Fechar
        </button>
      </div>

      <div>
        <label className="block text-xs text-muted-foreground mb-1">Data de publicação</label>
        <Input
          type="datetime-local"
          value={publishedAt}
          onChange={e => { setPublishedAt(e.target.value); setSaved(false); }}
          className="text-xs h-7"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {FIELDS.map(f => (
          <div key={f.key}>
            <label className="block text-xs text-muted-foreground mb-0.5">
              {f.icon} {f.label}
            </label>
            <Input
              type="number"
              min={0}
              value={data[f.key]}
              onChange={e => handleChange(f.key, e.target.value)}
              className="text-xs h-7"
            />
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs text-muted-foreground mb-0.5">Notas</label>
        <Textarea
          value={notes}
          onChange={e => { setNotes(e.target.value); setSaved(false); }}
          placeholder="Observações sobre o desempenho..."
          rows={2}
          className="text-xs resize-y min-h-0"
        />
      </div>

      <Button
        onClick={handleSave}
        disabled={saving}
        size="sm"
        className="text-xs"
      >
        {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
        {saving ? 'Salvando...' : saved ? 'Salvo!' : 'Salvar métricas'}
      </Button>
    </div>
  )
}
