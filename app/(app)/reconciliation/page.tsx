// Bank Reconciliation Page (Server Component)
// Shows past reconciliations and a form to run new ones.

import { createServerClient } from '@/lib/supabase/server'
import { formatDateTime } from '@/lib/utils'
import { ReconciliationForm } from '@/components/reconciliation/reconciliation-form'

export default async function ReconciliationPage() {
  const supabase = await createServerClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user!.id)
    .single()

  // Fetch past reconciliations
  const { data: reconciliations } = await supabase
    .from('bank_reconciliations')
    .select('*')
    .eq('company_id', profile!.company_id)
    .order('created_at', { ascending: false })
    .limit(20)

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-800">Bank Reconciliation</h1>

      {/* New reconciliation form */}
      <ReconciliationForm />

      {/* Past reconciliations */}
      {reconciliations && reconciliations.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Past Reconciliations</h2>
          <div className="space-y-2">
            {reconciliations.map(r => {
              const summary = r.summary as Record<string, number> | null
              return (
                <div key={r.id} className="flex items-center justify-between rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{r.name}</p>
                    <p className="text-xs text-slate-400">{formatDateTime(r.created_at)}</p>
                  </div>
                  {summary && (
                    <div className="flex gap-4 text-xs">
                      <span className="text-green-600">{summary.matched} matched</span>
                      <span className="text-amber-600">{summary.bankOnly} bank only</span>
                      <span className="text-red-600">{summary.loggedOnly} logged only</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
