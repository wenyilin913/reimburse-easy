// Company Settings Page
import { createServerClient } from '@/lib/supabase/server'
import { CompanyForm } from '@/components/settings/company-form'

export default async function CompanySettingsPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('company:companies(*)')
    .eq('id', user!.id)
    .single()

  const company = profile?.company as { id: string; name: string; slug: string; base_currency: string; created_at: string; updated_at: string } | null

  if (!company) {
    return <p className="text-sm text-slate-400">Company not found</p>
  }

  return <CompanyForm company={company} />
}
