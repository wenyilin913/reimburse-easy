// Dashboard Page (Server Component)
// Fetches all expense data for the company and calculates KPIs.
// All data fetching happens on the server — fast and secure.

import { createServerClient } from '@/lib/supabase/server'
import { KpiCards } from '@/components/dashboard/kpi-cards'
import { CategoryChart } from '@/components/dashboard/category-chart'
import { EmployeeChart } from '@/components/dashboard/employee-chart'

export default async function DashboardPage() {
  const supabase = await createServerClient()

  // Get current user's company_id
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user!.id)
    .single()

  const companyId = profile!.company_id

  // Fetch all expenses for this company
  const { data: expenses } = await supabase
    .from('expenses')
    .select('usd_amount, status, category, employee_id')
    .eq('company_id', companyId)

  const allExpenses = expenses ?? []

  // Calculate KPIs
  const kpi = {
    total:    { amount: 0, count: allExpenses.length },
    pending:  { amount: 0, count: 0 },
    approved: { amount: 0, count: 0 },
    paid:     { amount: 0, count: 0 },
  }

  for (const exp of allExpenses) {
    kpi.total.amount += Number(exp.usd_amount)
    if (exp.status === 'pending' || exp.status === 'submitted') {
      kpi.pending.amount += Number(exp.usd_amount)
      kpi.pending.count++
    } else if (exp.status === 'approved') {
      kpi.approved.amount += Number(exp.usd_amount)
      kpi.approved.count++
    } else if (exp.status === 'paid') {
      kpi.paid.amount += Number(exp.usd_amount)
      kpi.paid.count++
    }
  }

  // Aggregate by category
  const categoryMap = new Map<string, { amount: number; count: number }>()
  for (const exp of allExpenses) {
    const current = categoryMap.get(exp.category) ?? { amount: 0, count: 0 }
    current.amount += Number(exp.usd_amount)
    current.count++
    categoryMap.set(exp.category, current)
  }
  const categoryData = Array.from(categoryMap.entries())
    .map(([category, data]) => ({ category, ...data }))
    .sort((a, b) => b.amount - a.amount)

  // Aggregate by employee — need to fetch employee names
  const employeeIds = [...new Set(allExpenses.map(e => e.employee_id))]
  const { data: employees } = employeeIds.length > 0
    ? await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', employeeIds)
    : { data: [] }

  const employeeNameMap = new Map((employees ?? []).map(e => [e.id, e.full_name]))

  const employeeMap = new Map<string, { amount: number; count: number }>()
  for (const exp of allExpenses) {
    const name = employeeNameMap.get(exp.employee_id) ?? 'Unknown'
    const current = employeeMap.get(name) ?? { amount: 0, count: 0 }
    current.amount += Number(exp.usd_amount)
    current.count++
    employeeMap.set(name, current)
  }
  const employeeData = Array.from(employeeMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.amount - a.amount)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>

      {/* KPI Cards */}
      <KpiCards data={kpi} />

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CategoryChart data={categoryData} />
        <EmployeeChart data={employeeData} />
      </div>
    </div>
  )
}
