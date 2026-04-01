// Exchange Rate Settings Page
import { createServerClient } from '@/lib/supabase/server'
import { ExchangeRateEditor } from '@/components/settings/exchange-rate-editor'

export default async function ExchangeRatesPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user!.id)
    .single()

  // Get latest rate per currency
  const { data: rates } = await supabase
    .from('exchange_rates')
    .select('*')
    .eq('company_id', profile!.company_id)
    .order('effective_date', { ascending: false })

  // Deduplicate: keep only latest per currency
  const latestRates: typeof rates = []
  const seen = new Set<string>()
  for (const rate of (rates ?? [])) {
    if (!seen.has(rate.currency)) {
      seen.add(rate.currency)
      latestRates.push(rate)
    }
  }

  return <ExchangeRateEditor rates={latestRates} companyId={profile!.company_id} />
}
