import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getOverviewData } from '@/app/actions/overview'
import { OverviewClient } from '@/components/overview/OverviewClient'

export const dynamic = 'force-dynamic'

export default async function OverviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const data = await getOverviewData()
  return <OverviewClient data={data} userId={user.id} />
}
