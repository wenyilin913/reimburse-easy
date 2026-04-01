// Audit Log Page (Server Component)
// Shows an immutable history of all actions in the company.
// Admin-only: who did what, when, to which entity.

import { createServerClient } from '@/lib/supabase/server'
import { formatDateTime } from '@/lib/utils'

export default async function AuditLogPage() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user!.id)
    .single()

  // Fetch recent audit logs
  // Fetch recent audit logs (cast to bypass strict relationship typing)
  const { data: logs } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('company_id', profile!.company_id)
    .order('created_at', { ascending: false })
    .limit(100)

  // Fetch user names for display
  const userIds = [...new Set((logs ?? []).map(l => l.user_id).filter(Boolean))] as string[]
  const { data: users } = userIds.length > 0
    ? await supabase.from('profiles').select('id, full_name').in('id', userIds)
    : { data: [] }
  const userNameMap = new Map((users ?? []).map(u => [u.id, u.full_name]))

  return (
    <div>
      <p className="mb-4 text-sm text-slate-500">
        Immutable record of all actions. This data cannot be modified or deleted.
      </p>

      {(!logs || logs.length === 0) ? (
        <div className="rounded-xl bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-slate-400">No audit logs yet. Actions will appear here as the app is used.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-left text-xs font-bold uppercase tracking-wider text-white">
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map(log => {
                return (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      {(log.user_id && userNameMap.get(log.user_id)) ?? 'System'}
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-slate-700">
                        {log.action}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {log.entity_type}
                      {log.entity_id && (
                        <span className="ml-1 text-slate-400">({log.entity_id.slice(0, 8)}...)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-xs text-slate-400">
                      {log.metadata ? JSON.stringify(log.metadata) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
