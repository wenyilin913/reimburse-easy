// Folders Browser Page (Server Component)
// Fetches all folders for the company with aggregate stats,
// then passes them to the FolderGrid client component.

import { createServerClient } from '@/lib/supabase/server'
import { FolderGrid } from '@/components/folders/folder-grid'

export default async function FoldersPage() {
  const supabase = await createServerClient()

  // Get user's company_id
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user!.id)
    .single()

  const companyId = profile!.company_id

  // Fetch all folders with employee info
  const { data: folders } = await supabase
    .from('folders')
    .select('*, employee:profiles!folders_employee_id_fkey(full_name)')
    .eq('company_id', companyId)
    .order('month', { ascending: false })

  // Fetch expense aggregates per folder
  const { data: expenses } = await supabase
    .from('expenses')
    .select('folder_id, usd_amount')
    .eq('company_id', companyId)

  // Fetch receipt counts per folder
  const { data: receipts } = await supabase
    .from('receipts')
    .select('folder_id')
    .eq('company_id', companyId)

  // Build aggregates
  const expensesByFolder = new Map<string, { count: number; total: number }>()
  for (const exp of (expenses ?? [])) {
    const current = expensesByFolder.get(exp.folder_id) ?? { count: 0, total: 0 }
    current.count++
    current.total += Number(exp.usd_amount)
    expensesByFolder.set(exp.folder_id, current)
  }

  const receiptsByFolder = new Map<string, number>()
  for (const r of (receipts ?? [])) {
    if (r.folder_id) {
      receiptsByFolder.set(r.folder_id, (receiptsByFolder.get(r.folder_id) ?? 0) + 1)
    }
  }

  // Transform for the client component
  const folderCards = (folders ?? []).map(f => {
    const employee = f.employee as { full_name: string } | null
    const stats = expensesByFolder.get(f.id) ?? { count: 0, total: 0 }
    return {
      id: f.id,
      employeeName: employee?.full_name ?? 'Unknown',
      month: f.month,
      expenseCount: stats.count,
      receiptCount: receiptsByFolder.get(f.id) ?? 0,
      totalUsd: stats.total,
      status: f.status,
    }
  })

  // Fetch employees for the "New Folder" modal
  const { data: employees } = await supabase
    .from('profiles')
    .select('*')
    .eq('company_id', companyId)
    .eq('is_active', true)
    .order('full_name')

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Monthly Folders</h1>
      <FolderGrid
        folders={folderCards}
        employees={employees ?? []}
        companyId={companyId}
      />
    </div>
  )
}
