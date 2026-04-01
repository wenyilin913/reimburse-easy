'use client'

// New Folder Modal
// Form to create a new monthly expense folder.
// Selects an employee and a month (YYYY-MM).

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types/database'

interface NewFolderModalProps {
  open: boolean
  onClose: () => void
  employees: Profile[]
  companyId: string
}

export function NewFolderModal({ open, onClose, employees, companyId }: NewFolderModalProps) {
  const router = useRouter()
  const [employeeId, setEmployeeId] = useState('')
  const [month, setMonth] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!employeeId || !month) {
      setError('Please select an employee and month')
      setLoading(false)
      return
    }

    const supabase = createClient()
    const { error: dbError } = await supabase.from('folders').insert({
      company_id: companyId,
      employee_id: employeeId,
      month,
    })

    if (dbError) {
      if (dbError.code === '23505') {
        setError('A folder for this employee and month already exists')
      } else {
        setError(dbError.message)
      }
      setLoading(false)
      return
    }

    setLoading(false)
    onClose()
    router.refresh()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-slate-800">New Monthly Folder</h2>
        <p className="mt-1 text-sm text-slate-500">Create an expense folder for an employee</p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Employee select */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Employee
            </label>
            <select
              value={employeeId}
              onChange={e => setEmployeeId(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Select employee...</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} {emp.department ? `(${emp.department})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Month picker */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Month
            </label>
            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
