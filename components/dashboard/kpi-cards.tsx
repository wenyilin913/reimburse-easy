// KPI Cards Component
// Displays 4 summary cards: Total Claimed, Pending, Approved, Paid Out.
// Each card shows the dollar amount and count of expenses.

import { cn, formatCurrency } from '@/lib/utils'

interface KpiData {
  total: { amount: number; count: number }
  pending: { amount: number; count: number }
  approved: { amount: number; count: number }
  paid: { amount: number; count: number }
}

const cards = [
  { key: 'total' as const,    label: 'Total Claimed', color: 'border-blue-500',   bg: 'bg-blue-50',   textColor: 'text-blue-700' },
  { key: 'pending' as const,  label: 'Pending',       color: 'border-amber-500',  bg: 'bg-amber-50',  textColor: 'text-amber-700' },
  { key: 'approved' as const, label: 'Approved',      color: 'border-green-500',  bg: 'bg-green-50',  textColor: 'text-green-700' },
  { key: 'paid' as const,     label: 'Paid Out',      color: 'border-purple-500', bg: 'bg-purple-50', textColor: 'text-purple-700' },
]

export function KpiCards({ data }: { data: KpiData }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(card => (
        <div
          key={card.key}
          className={cn(
            'rounded-xl border-l-4 bg-white p-5 shadow-sm',
            card.color
          )}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {card.label}
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-800">
            {formatCurrency(data[card.key].amount)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {data[card.key].count} expense{data[card.key].count !== 1 ? 's' : ''}
          </p>
        </div>
      ))}
    </div>
  )
}
