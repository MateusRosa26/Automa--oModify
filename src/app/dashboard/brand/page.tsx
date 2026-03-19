import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { BrandContextEditor } from '@/components/brand/BrandContextEditor'
import type { UserRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export default async function BrandPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profileData }, { data: brandData }] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('brand_context').select('*').limit(1).single(),
  ])

  const profile = profileData as UserRow | null
  const canEdit = profile ? ['admin', 'operator'].includes(profile.role) : false

  return (
    <BrandContextEditor
      initialData={brandData}
      canEdit={canEdit}
    />
  )
}
