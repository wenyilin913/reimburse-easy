// Audit logging helper
// Call this function whenever a significant action happens.
// It writes an immutable record to the audit_logs table.
//
// Usage:
//   await logAudit(supabase, {
//     action: 'expense.approved',
//     entityType: 'expense',
//     entityId: expense.id,
//     metadata: { old_status: 'submitted', new_status: 'approved' }
//   })

import { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database'

type AuditAction =
  | 'expense.created' | 'expense.updated' | 'expense.deleted'
  | 'expense.submitted' | 'expense.approved' | 'expense.rejected' | 'expense.paid'
  | 'folder.created' | 'folder.submitted' | 'folder.approved' | 'folder.rejected'
  | 'receipt.uploaded' | 'receipt.deleted' | 'receipt.linked'
  | 'employee.created' | 'employee.updated' | 'employee.deleted'
  | 'settings.updated'
  | 'reconciliation.created' | 'reconciliation.completed'

interface AuditParams {
  action: AuditAction
  entityType: string
  entityId?: string
  metadata?: Record<string, unknown>
}

export async function logAudit(
  supabase: SupabaseClient<Database>,
  params: AuditParams
) {
  // Get the current user's info
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  // Get the user's company_id
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .single()

  if (!profile) return

  await supabase.from('audit_logs').insert({
    company_id: profile.company_id,
    user_id: user.id,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? null,
  })
}
