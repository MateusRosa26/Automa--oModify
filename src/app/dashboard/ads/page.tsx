import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { CampaignRow } from '@/components/ads/CampaignRow'
import type { MetaCampaignSnapshotRow } from '@/types/database'
import { subDays, format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function AdsPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const thirtyDaysAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd')

  const { data: snapshots } = await supabase
    .from('meta_campaign_snapshots')
    .select('*')
    .gte('date', thirtyDaysAgo)
    .order('date', { ascending: true })

  const allSnapshots = (snapshots as MetaCampaignSnapshotRow[]) ?? []

  // Group by campaign_id
  const byCampaign = new Map<string, MetaCampaignSnapshotRow[]>()
  for (const s of allSnapshots) {
    if (!byCampaign.has(s.campaign_id)) byCampaign.set(s.campaign_id, [])
    byCampaign.get(s.campaign_id)!.push(s)
  }

  // Summary totals (last available day per campaign)
  const campaigns = Array.from(byCampaign.entries()).map(([id, snaps]) => {
    const sorted = [...snaps].sort((a, b) => b.date.localeCompare(a.date))
    const latest = sorted[0]
    const previous = sorted[1] ?? null
    return { id, name: latest.campaign_name, latest, previous, snapshots: snaps }
  })

  const totalSpend = campaigns.reduce((sum, c) => sum + c.latest.spend, 0)
  const totalClicks = campaigns.reduce((sum, c) => sum + c.latest.clicks, 0)
  const totalImpressions = campaigns.reduce((sum, c) => sum + c.latest.impressions, 0)
  const totalConversions = campaigns.reduce((sum, c) => sum + c.latest.conversions, 0)

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Meta Ads</h1>
        <p className="text-muted-foreground text-sm mt-1">Métricas atualizadas diariamente à meia-noite</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Gasto total (hoje)', value: `R$ ${totalSpend.toFixed(2)}` },
          { label: 'Cliques (hoje)', value: totalClicks.toLocaleString('pt-BR') },
          { label: 'Impressões (hoje)', value: totalImpressions.toLocaleString('pt-BR') },
          { label: 'Conversões (hoje)', value: totalConversions.toLocaleString('pt-BR') },
        ].map(({ label, value }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold text-foreground mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Campaign list */}
      {campaigns.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-base">Nenhuma campanha encontrada</p>
          <p className="text-sm mt-1">Os dados são coletados automaticamente via n8n à meia-noite</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">{campaigns.length} campanha{campaigns.length !== 1 ? 's' : ''} ativa{campaigns.length !== 1 ? 's' : ''}</p>
          {campaigns.map(({ id, name, latest, previous, snapshots: snaps }) => (
            <CampaignRow
              key={id}
              campaignId={id}
              campaignName={name}
              latest={latest}
              snapshots={snaps}
              previous={previous}
            />
          ))}
        </div>
      )}
    </div>
  )
}
