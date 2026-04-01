'use client'

// Add / Edit Expense Modal
// Form for creating or editing an expense within a folder.
// Auto-calculates USD amount from original amount * exchange rate.

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { CATEGORIES, CARD_TYPES, CURRENCIES, EXPENSE_STATUSES } from '@/lib/constants'
import type { Expense, ExchangeRate, Receipt, ExpenseStatus } from '@/lib/types/database'

interface ExpenseFormModalProps {
  open: boolean
  onClose: () => void
  folderId: string
  companyId: string
  employeeId: string
  expense?: Expense | null        // null = create new, Expense = edit
  exchangeRates: ExchangeRate[]
  receipts: Receipt[]
}

export function ExpenseFormModal({
  open, onClose, folderId, companyId, employeeId,
  expense, exchangeRates, receipts,
}: ExpenseFormModalProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form fields
  const [date, setDate] = useState(expense?.date ?? new Date().toISOString().split('T')[0])
  const [category, setCategory] = useState(expense?.category ?? CATEGORIES[0])
  const [description, setDescription] = useState(expense?.description ?? '')
  const [currency, setCurrency] = useState(expense?.currency ?? 'USD')
  const [originalAmount, setOriginalAmount] = useState(expense?.original_amount?.toString() ?? '')
  const [cardType, setCardType] = useState(expense?.card_type ?? CARD_TYPES[0])
  const [receiptId, setReceiptId] = useState(expense?.receipt_id ?? '')
  const [status, setStatus] = useState<ExpenseStatus>(expense?.status ?? 'pending')
  const [remarks, setRemarks] = useState(expense?.remarks ?? '')

  // Get exchange rate for selected currency
  const fxRate = exchangeRates.find(r => r.currency === currency)?.rate_to_usd ?? 1
  const usdAmount = Number(originalAmount || 0) * fxRate

  // Reset form when expense changes
  useEffect(() => {
    if (expense) {
      setDate(expense.date)
      setCategory(expense.category)
      setDescription(expense.description)
      setCurrency(expense.currency)
      setOriginalAmount(expense.original_amount.toString())
      setCardType(expense.card_type)
      setReceiptId(expense.receipt_id ?? '')
      setStatus(expense.status)
      setRemarks(expense.remarks ?? '')
    } else {
      setDate(new Date().toISOString().split('T')[0])
      setCategory(CATEGORIES[0])
      setDescription('')
      setCurrency('USD')
      setOriginalAmount('')
      setCardType(CARD_TYPES[0])
      setReceiptId('')
      setStatus('pending')
      setRemarks('')
    }
  }, [expense])

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!description.trim()) {
      setError('Description is required')
      setLoading(false)
      return
    }

    if (!originalAmount || Number(originalAmount) <= 0) {
      setError('Amount must be greater than 0')
      setLoading(false)
      return
    }

    const supabase = createClient()
    const data = {
      company_id: companyId,
      folder_id: folderId,
      employee_id: employeeId,
      date,
      category,
      description: description.trim(),
      currency,
      original_amount: Number(originalAmount),
      exchange_rate: fxRate,
      usd_amount: Math.round(usdAmount * 100) / 100,
      card_type: cardType,
      receipt_id: receiptId || null,
      status,
      remarks: remarks.trim() || null,
    }

    if (expense) {
      // Update existing expense
      const { error: dbError } = await supabase
        .from('expenses')
        .update(data)
        .eq('id', expense.id)

      if (dbError) {
        setError(dbError.message)
        setLoading(false)
        return
      }
    } else {
      // Create new expense
      const { error: dbError } = await supabase
        .from('expenses')
        .insert(data)

      if (dbError) {
        setError(dbError.message)
        setLoading(false)
        return
      }
    }

    setLoading(false)
    onClose()
    router.refresh()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-slate-800">
          {expense ? 'Edit Expense' : 'Add Expense'}
        </h2>

        {error && (
          <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Date + Category row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. Taxi to airport"
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Currency + Amount row */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Currency</label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Amount</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={originalAmount}
                onChange={e => setOriginalAmount(e.target.value)}
                placeholder="0.00"
                required
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">USD Amount</label>
              <div className="mt-1 flex h-[38px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700">
                ${usdAmount.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Card + Receipt row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Paid With</label>
              <select
                value={cardType}
                onChange={e => setCardType(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {CARD_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Receipt</label>
              <select
                value={receiptId}
                onChange={e => setReceiptId(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">No receipt</option>
                {receipts.map(r => (
                  <option key={r.id} value={r.id}>{r.file_name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Status</label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value as ExpenseStatus)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {EXPENSE_STATUSES.map(s => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Remarks</label>
            <textarea
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              rows={2}
              placeholder="Optional notes..."
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Saving...' : expense ? 'Update Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
