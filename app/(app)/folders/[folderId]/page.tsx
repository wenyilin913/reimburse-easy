// Folder Detail Page (Server Component)
// Shows the expenses and receipts for a specific employee+month folder.
// Fetches all data server-side, then passes to client components.

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { formatMonth } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { ExpenseTable } from '@/components/folders/expense-table'
import { ReceiptGallery } from '@/components/folders/receipt-gallery'
import type { UserRole } from '@/lib/types/database'

export default async function FolderDetailPage({
  params,
}: {
  params: Promise<{ folderId: string }>
}) {
  const { folderId } = await params
  const supabase = await createServerClient()

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id, role')
    .eq('id', user!.id)
    .single()

  // Fetch folder with employee info
  const { data: folder } = await supabase
    .from('folders')
    .select('*, employee:profiles!folders_employee_id_fkey(full_name, department)')
    .eq('id', folderId)
    .single()

  if (!folder) notFound()

  const employee = folder.employee as { full_name: string; department: string | null } | null

  // Fetch expenses for this folder
  const { data: expenses } = await supabase
    .from('expenses')
    .select('*')
    .eq('folder_id', folderId)
    .order('date', { ascending: true })

  // Fetch receipts for this folder
  const { data: receipts } = await supabase
    .from('receipts')
    .select('*')
    .eq('folder_id', folderId)
    .order('created_at', { ascending: false })

  // Fetch exchange rates for the company
  const { data: exchangeRates } = await supabase
    .from('exchange_rates')
    .select('*')
    .eq('company_id', profile!.company_id)
    .order('effective_date', { ascending: false })

  // Deduplicate exchange rates (keep latest per currency)
  const latestRates = new Map<string, typeof exchangeRates extends (infer T)[] | null ? T : never>()
  for (const rate of (exchangeRates ?? [])) {
    if (!latestRates.has(rate.currency)) {
      latestRates.set(rate.currency, rate)
    }
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link href="/folders" className="hover:text-blue-600">Folders</Link>
        <span>/</span>
        <span className="font-medium text-slate-800">
          {employee?.full_name ?? 'Unknown'} — {formatMonth(folder.month)}
        </span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {employee?.full_name ?? 'Unknown'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {formatMonth(folder.month)}
            {employee?.department && ` — ${employee.department}`}
          </p>
        </div>
        <Badge status={folder.status} className="text-sm" />
      </div>

      {/* Expenses Section */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Expenses</h2>
        <ExpenseTable
          folder={folder}
          expenses={expenses ?? []}
          exchangeRates={Array.from(latestRates.values())}
          receipts={receipts ?? []}
          userRole={profile!.role as UserRole}
          userId={user!.id}
          companyId={profile!.company_id}
        />
      </div>

      {/* Receipts Section */}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Receipts</h2>
        <ReceiptGallery
          receipts={receipts ?? []}
          folderId={folderId}
          canUpload={folder.employee_id === user!.id && (folder.status === 'open' || folder.status === 'rejected')}
        />
      </div>
    </div>
  )
}
