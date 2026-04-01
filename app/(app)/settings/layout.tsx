// Settings Layout — adds a tab bar for settings sub-pages
import Link from 'next/link'

const tabs = [
  { name: 'Company', href: '/settings/company' },
  { name: 'Employees', href: '/settings/employees' },
  { name: 'Exchange Rates', href: '/settings/exchange-rates' },
  { name: 'Audit Log', href: '/settings/audit-log' },
]

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Settings</h1>

      {/* Tab navigation */}
      <nav className="flex gap-1 border-b border-slate-200">
        {tabs.map(tab => (
          <Link
            key={tab.href}
            href={tab.href}
            className="border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
          >
            {tab.name}
          </Link>
        ))}
      </nav>

      {children}
    </div>
  )
}
