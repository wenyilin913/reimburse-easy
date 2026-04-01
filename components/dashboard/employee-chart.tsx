// Employee Breakdown Chart
// Shows a horizontal bar chart of expenses by employee.

import { formatCurrency } from '@/lib/utils'

interface EmployeeData {
  name: string
  amount: number
  count: number
}

const DOT_COLORS = [
  'bg-blue-400', 'bg-green-400', 'bg-amber-400', 'bg-purple-400',
  'bg-red-400', 'bg-teal-400', 'bg-pink-400', 'bg-indigo-400',
]

export function EmployeeChart({ data }: { data: EmployeeData[] }) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">By Employee</h3>
        <p className="mt-4 text-center text-sm text-slate-400">No expenses yet</p>
      </div>
    )
  }

  const maxAmount = Math.max(...data.map(d => d.amount))

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-sm font-bold text-slate-800">By Employee</h3>
      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={item.name}>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-slate-600">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${DOT_COLORS[i % DOT_COLORS.length]}`} />
                {item.name}
              </span>
              <span className="font-semibold text-slate-800">
                {formatCurrency(item.amount)} ({item.count})
              </span>
            </div>
            <div className="mt-1 ml-4.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-slate-400 transition-all"
                style={{ width: `${(item.amount / maxAmount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
