'use client'

// Expense Table Component
// Displays expenses in a table with actions (edit, delete).
// Includes folder-level action buttons (submit, approve, etc.)

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { ExpenseFormModal } from '@/components/folders/expense-form-modal'
import type { Expense, ExchangeRate, Receipt, Folder, UserRole } from '@/lib/types/database'

interface ExpenseTableProps {
  folder: Folder
  expenses: Expense[]
  exchangeRates: ExchangeRate[]
  receipts: Receipt[]
  userRole: UserRole
  userId: string
  companyId: string
}

export function ExpenseTable({
  folder, expenses, exchangeRates, receipts, userRole, userId, companyId,
}: ExpenseTableProps) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)

  const isOwner = folder.employee_id === userId
  const canEdit = isOwner && (folder.status === 'open' || folder.status === 'rejected')
  const canApprove = userRole === 'admin' || userRole === 'approver'
  const canMarkPaid = userRole === 'admin'

  function openNew() {
    setEditingExpense(null)
    setModalOpen(true)
  }

  function openEdit(expense: Expense) {
    setEditingExpense(expense)
    setModalOpen(true)
  }

  async function deleteExpense(id: string) {
    if (!confirm('Delete this expense?')) return
    const supabase = createClient()
    await supabase.from('expenses').delete().eq('id', id)
    router.refresh()
  }

  async function submitFolder() {
    if (!confirm('Submit all expenses for approval?')) return
    const supabase = createClient()
    // Update all expenses to "submitted"
    await supabase
      .from('expenses')
      .update({ status: 'submitted' })
      .eq('folder_id', folder.id)
      .eq('status', 'pending')
    // Update folder status
    await supabase
      .from('folders')
      .update({ status: 'submitted', submitted_at: new Date().toISOString() })
      .eq('id', folder.id)
    router.refresh()
  }

  async function approveFolder() {
    if (!confirm('Approve all submitted expenses?')) return
    const supabase = createClient()
    await supabase
      .from('expenses')
      .update({ status: 'approved' })
      .eq('folder_id', folder.id)
      .eq('status', 'submitted')
    await supabase
      .from('folders')
      .update({ status: 'approved', approved_by: userId, approved_at: new Date().toISOString() })
      .eq('id', folder.id)

    // Create notification for the folder owner
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('notifications').insert({
        company_id: companyId,
        user_id: folder.employee_id,
        type: 'approved',
        title: 'Expenses Approved',
        message: `Your ${folder.month} expenses have been approved.`,
        entity_type: 'folder',
        entity_id: folder.id,
      })
    }
    router.refresh()
  }

  async function rejectFolder() {
    const reason = prompt('Rejection reason:')
    if (!reason) return
    const supabase = createClient()
    await supabase
      .from('expenses')
      .update({ status: 'rejected' })
      .eq('folder_id', folder.id)
      .eq('status', 'submitted')
    await supabase
      .from('folders')
      .update({ status: 'rejected', rejection_reason: reason })
      .eq('id', folder.id)

    await supabase.from('notifications').insert({
      company_id: companyId,
      user_id: folder.employee_id,
      type: 'rejected',
      title: 'Expenses Rejected',
      message: `Your ${folder.month} expenses were rejected: ${reason}`,
      entity_type: 'folder',
      entity_id: folder.id,
    })
    router.refresh()
  }

  async function markPaid() {
    if (!confirm('Mark all approved expenses as paid?')) return
    const supabase = createClient()
    await supabase
      .from('expenses')
      .update({ status: 'paid' })
      .eq('folder_id', folder.id)
      .eq('status', 'approved')
    await supabase
      .from('folders')
      .update({ status: 'paid' })
      .eq('id', folder.id)

    await supabase.from('notifications').insert({
      company_id: companyId,
      user_id: folder.employee_id,
      type: 'paid',
      title: 'Expenses Paid',
      message: `Your ${folder.month} expenses have been marked as paid.`,
      entity_type: 'folder',
      entity_id: folder.id,
    })
    router.refresh()
  }

  // Calculate total
  const total = expenses.reduce((sum, e) => sum + Number(e.usd_amount), 0)

  return (
    <div>
      {/* Action bar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {canEdit && (
          <button
            onClick={openNew}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Expense
          </button>
        )}

        <div className="flex-1" />

        {/* Workflow buttons */}
        {isOwner && folder.status === 'open' && expenses.length > 0 && (
          <button onClick={submitFolder} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">
            Submit for Approval
          </button>
        )}
        {canApprove && folder.status === 'submitted' && (
          <>
            <button onClick={approveFolder} className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
              Approve
            </button>
            <button onClick={rejectFolder} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700">
              Reject
            </button>
          </>
        )}
        {canMarkPaid && folder.status === 'approved' && (
          <button onClick={markPaid} className="rounded-lg bg-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-700">
            Mark as Paid
          </button>
        )}
      </div>

      {/* Rejection reason */}
      {folder.status === 'rejected' && folder.rejection_reason && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
          <strong>Rejected:</strong> {folder.rejection_reason}
        </div>
      )}

      {/* Table */}
      {expenses.length === 0 ? (
        <div className="rounded-xl bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-slate-400">No expenses yet. Add one to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800 text-left text-xs font-bold uppercase tracking-wider text-white">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3 text-right">Original</th>
                <th className="px-4 py-3 text-right">USD</th>
                <th className="px-4 py-3">Card</th>
                <th className="px-4 py-3">Status</th>
                {canEdit && <th className="px-4 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((exp, i) => (
                <tr key={exp.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(exp.date)}</td>
                  <td className="px-4 py-3">{exp.category}</td>
                  <td className="px-4 py-3 max-w-xs truncate">{exp.description}</td>
                  <td className="px-4 py-3">{exp.currency}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatCurrency(exp.original_amount, exp.currency)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                    {formatCurrency(exp.usd_amount)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{exp.card_type}</td>
                  <td className="px-4 py-3"><Badge status={exp.status} /></td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEdit(exp)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Edit"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => deleteExpense(exp.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Delete"
                        >
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-bold">
                <td colSpan={6} className="px-4 py-3 text-right">Total</td>
                <td className="px-4 py-3 text-right">{formatCurrency(total)}</td>
                <td colSpan={canEdit ? 3 : 2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Expense Form Modal */}
      <ExpenseFormModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingExpense(null) }}
        folderId={folder.id}
        companyId={companyId}
        employeeId={folder.employee_id}
        expense={editingExpense}
        exchangeRates={exchangeRates}
        receipts={receipts}
      />
    </div>
  )
}
