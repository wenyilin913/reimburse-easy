'use client'

// Exchange Rate Editor
// Inline-editable table of FX rates.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { CURRENCIES } from '@/lib/constants'
import type { ExchangeRate } from '@/lib/types/database'

interface ExchangeRateEditorProps {
  rates: ExchangeRate[]
  companyId: string
}

export function ExchangeRateEditor({ rates, companyId }: ExchangeRateEditorProps) {
  const router = useRouter()
  const [saving, setSaving] = useState<string | null>(null)

  // Build a map of current rates
  const rateMap = new Map(rates.map(r => [r.currency, r]))

  async function updateRate(currency: string, newRate: string) {
    const rate = parseFloat(newRate)
    if (isNaN(rate) || rate <= 0) return

    setSaving(currency)
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]

    // Upsert: insert new rate for today, or update if exists
    const existing = rateMap.get(currency)
    if (existing && existing.effective_date === today) {
      await supabase
        .from('exchange_rates')
        .update({ rate_to_usd: rate })
        .eq('id', existing.id)
    } else {
      await supabase.from('exchange_rates').insert({
        company_id: companyId,
        currency,
        rate_to_usd: rate,
        effective_date: today,
      })
    }

    setSaving(null)
    router.refresh()
  }

  return (
    <div className="max-w-lg space-y-4">
      <p className="text-sm text-slate-500">
        Set how much 1 unit of each currency is worth in USD.
      </p>

      <div className="divide-y divide-slate-100 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        {CURRENCIES.map(c => {
          const currentRate = rateMap.get(c.code)?.rate_to_usd ?? 1
          return (
            <div key={c.code} className="flex items-center justify-between px-4 py-3">
              <div>
                <span className="text-sm font-medium text-slate-800">{c.code}</span>
                <span className="ml-2 text-xs text-slate-400">{c.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">1 {c.code} =</span>
                <input
                  type="number"
                  step="0.000001"
                  min="0"
                  defaultValue={currentRate}
                  onBlur={e => updateRate(c.code, e.target.value)}
                  className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-right text-sm focus:border-blue-500 focus:outline-none"
                />
                <span className="text-xs text-slate-400">USD</span>
                {saving === c.code && <span className="text-xs text-blue-500">Saving...</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
