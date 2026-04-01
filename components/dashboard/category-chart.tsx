// Category Breakdown Chart
// Shows a horizontal bar chart of expenses by category.
// Pure CSS — no charting library needed.

import { formatCurrency } from '@/lib/utils'

interface CategoryData {
  category: string
  amount: number
  count: number
}

const COLORS = [
  'bg-blue-500', 'bg-green-500', 'bg-amber-500', 'bg-purple-500',
  'bg-red-500', 'bg-teal-500', 'bg-pink-500', 'bg-indigo-500',
]

export function CategoryChart({ data }: { data: CategoryData[] }) {
  if (data.length === 0) {
    return (
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">By Category</h3>
        <p className="mt-4 text-center text-sm text-slate-400">No expenses yet</p>
      </div>
    )
  }

  const maxAmount = Math.max(...data.map(d => d.amount))

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-sm font-bold text-slate-800">By Category</h3>
      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={item.category}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">{item.category}</span>
              <span className="font-semibold text-slate-800">
                {formatCurrency(item.amount)} ({item.count})
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${COLORS[i % COLORS.length]} transition-all`}
                style={{ width: `${(item.amount / maxAmount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
