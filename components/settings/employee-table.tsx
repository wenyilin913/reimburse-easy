'use client'

// Employee Management Table
// Shows all employees with their roles, departments, and bank details.
// Admins can add, edit roles, and deactivate employees.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { ROLE_CONFIG } from '@/lib/constants'
import type { Profile, UserRole } from '@/lib/types/database'

interface EmployeeTableProps {
  employees: Profile[]
  companyId: string
}

export function EmployeeTable({ employees, companyId }: EmployeeTableProps) {
  const router = useRouter()
  const [showAdd, setShowAdd] = useState(false)
  const [newEmployee, setNewEmployee] = useState({
    full_name: '', email: '', role: 'employee' as UserRole,
    department: '', bank_name: '', bank_account_no: '', bank_routing_no: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function addEmployee(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Call server API to create user + profile (requires admin privileges)
    const response = await fetch('/api/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEmployee),
    })

    const data = await response.json()
    if (!response.ok) {
      setError(data.error || 'Failed to add employee')
      setLoading(false)
      return
    }

    setShowAdd(false)
    setNewEmployee({ full_name: '', email: '', role: 'employee', department: '', bank_name: '', bank_account_no: '', bank_routing_no: '' })
    setLoading(false)
    router.refresh()
  }

  async function toggleActive(employee: Profile) {
    const supabase = createClient()
    await supabase
      .from('profiles')
      .update({ is_active: !employee.is_active })
      .eq('id', employee.id)
    router.refresh()
  }

  async function changeRole(employeeId: string, newRole: UserRole) {
    const supabase = createClient()
    await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', employeeId)
    router.refresh()
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">{employees.length} employee{employees.length !== 1 ? 's' : ''}</p>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Employee
        </button>
      </div>

      {/* Add employee form */}
      {showAdd && (
        <form onSubmit={addEmployee} className="mb-6 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          {error && <div className="mb-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Full Name" required value={newEmployee.full_name}
              onChange={e => setNewEmployee(p => ({ ...p, full_name: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none" />
            <input placeholder="Email" type="email" required value={newEmployee.email}
              onChange={e => setNewEmployee(p => ({ ...p, email: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none" />
            <select value={newEmployee.role}
              onChange={e => setNewEmployee(p => ({ ...p, role: e.target.value as UserRole }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">
              <option value="employee">Employee</option>
              <option value="approver">Approver</option>
              <option value="admin">Admin</option>
            </select>
            <input placeholder="Department" value={newEmployee.department}
              onChange={e => setNewEmployee(p => ({ ...p, department: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none" />
            <input placeholder="Bank Name" value={newEmployee.bank_name}
              onChange={e => setNewEmployee(p => ({ ...p, bank_name: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none" />
            <input placeholder="Account No." value={newEmployee.bank_account_no}
              onChange={e => setNewEmployee(p => ({ ...p, bank_account_no: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none" />
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Adding...' : 'Add Employee'}
            </button>
            <button type="button" onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Employee table */}
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-800 text-left text-xs font-bold uppercase tracking-wider text-white">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Bank</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map(emp => {
              const roleConfig = ROLE_CONFIG[emp.role]
              return (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{emp.full_name}</td>
                  <td className="px-4 py-3 text-slate-500">{emp.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={emp.role}
                      onChange={e => changeRole(emp.id, e.target.value as UserRole)}
                      className="rounded border border-slate-200 px-2 py-1 text-xs"
                    >
                      <option value="employee">Employee</option>
                      <option value="approver">Approver</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{emp.department ?? '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {emp.bank_name ? `${emp.bank_name} ****${emp.bank_account_no?.slice(-4) ?? ''}` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={emp.is_active ? 'approved' : 'rejected'} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(emp)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      {emp.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
