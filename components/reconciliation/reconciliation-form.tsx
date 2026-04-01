'use client'

// Bank Reconciliation Form
// Handles CSV/Excel upload, column mapping, and running reconciliation.
// This is the most complex client component — it manages multi-step state.

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { formatCurrency, formatDate } from '@/lib/utils'
import * as XLSX from 'xlsx'

// Step 1: Upload + column map → Step 2: Review → Step 3: Results
type Step = 'upload' | 'results'

interface BankTx {
  date: string
  description: string
  amount: number
}

interface ReconResult {
  reconciliationId: string
  summary: { matched: number; bankOnly: number; loggedOnly: number }
  matched: { bankDate: string; bankDesc: string; bankAmount: number; expenseDesc: string }[]
  bankOnly: { date: string; description: string; amount: number }[]
  loggedOnly: { date: string; description: string; amount: number }[]
}

export function ReconciliationForm() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('upload')
  const [name, setName] = useState('')
  const [dateTolerance, setDateTolerance] = useState(5)
  const [amountTolerance, setAmountTolerance] = useState(0.10)

  // CSV parsing state
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<string[][]>([])
  const [dateCol, setDateCol] = useState(0)
  const [descCol, setDescCol] = useState(1)
  const [amountCol, setAmountCol] = useState(2)
  const [negativeIsExpense, setNegativeIsExpense] = useState(false)

  // Manual entry
  const [manualText, setManualText] = useState('')
  const [mode, setMode] = useState<'csv' | 'manual'>('csv')

  // Results
  const [results, setResults] = useState<ReconResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Parse uploaded CSV/Excel file
  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const data = event.target?.result
      const workbook = XLSX.read(data, { type: 'binary' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const jsonData = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 })

      if (jsonData.length < 2) {
        setError('File must have at least a header row and one data row')
        return
      }

      setHeaders(jsonData[0].map(String))
      setRows(jsonData.slice(1).filter(row => row.some(cell => cell != null && cell !== '')))
      setError('')
    }
    reader.readAsBinaryString(file)
  }, [])

  // Parse date string flexibly
  function parseDateFlex(val: string): string {
    if (!val) return ''
    // Handle Excel serial dates
    const num = Number(val)
    if (!isNaN(num) && num > 30000 && num < 60000) {
      const date = new Date((num - 25569) * 86400 * 1000)
      return date.toISOString().split('T')[0]
    }
    // Try standard parsing
    const d = new Date(val)
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0]
    }
    return val
  }

  // Build bank transactions from CSV or manual input
  function buildTransactions(): BankTx[] {
    if (mode === 'manual') {
      return manualText
        .split('\n')
        .filter(line => line.trim())
        .map(line => {
          const parts = line.split('|').map(p => p.trim())
          return {
            date: parseDateFlex(parts[0] || ''),
            description: parts[1] || '',
            amount: Math.abs(parseFloat(parts[2] || '0')),
          }
        })
        .filter(t => t.date && !isNaN(t.amount))
    }

    return rows.map(row => {
      const rawAmount = parseFloat(String(row[amountCol] || '0').replace(/[,$\s]/g, ''))
      const amount = negativeIsExpense ? Math.abs(rawAmount) : rawAmount
      return {
        date: parseDateFlex(String(row[dateCol] || '')),
        description: String(row[descCol] || ''),
        amount: Math.abs(amount),
      }
    }).filter(t => t.date && !isNaN(t.amount) && t.amount > 0)
  }

  async function runReconciliation() {
    setError('')
    setLoading(true)

    const transactions = buildTransactions()
    if (transactions.length === 0) {
      setError('No valid transactions found')
      setLoading(false)
      return
    }

    if (!name.trim()) {
      setError('Please enter a name for this reconciliation')
      setLoading(false)
      return
    }

    const response = await fetch('/api/reconciliation/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        bankTransactions: transactions,
        dateTolerance,
        amountTolerance,
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      setError(data.error || 'Reconciliation failed')
      setLoading(false)
      return
    }

    setResults(data)
    setStep('results')
    setLoading(false)
    router.refresh()
  }

  // RESULTS VIEW
  if (step === 'results' && results) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setStep('upload'); setResults(null) }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            New Reconciliation
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl bg-green-50 p-5 ring-1 ring-green-200">
            <p className="text-xs font-bold uppercase text-green-700">Matched</p>
            <p className="mt-1 text-2xl font-extrabold text-green-800">{results.summary.matched}</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-5 ring-1 ring-amber-200">
            <p className="text-xs font-bold uppercase text-amber-700">Bank Only</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">{results.summary.bankOnly}</p>
          </div>
          <div className="rounded-xl bg-red-50 p-5 ring-1 ring-red-200">
            <p className="text-xs font-bold uppercase text-red-700">Logged Only</p>
            <p className="mt-1 text-2xl font-extrabold text-red-800">{results.summary.loggedOnly}</p>
          </div>
        </div>

        {/* Matched items */}
        {results.matched.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-bold text-green-700">Matched</h3>
            <div className="space-y-2">
              {results.matched.map((m, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-green-50 p-3 text-sm ring-1 ring-green-200">
                  <div>
                    <span className="font-medium">{formatDate(m.bankDate)}</span>
                    <span className="ml-2 text-slate-600">{m.bankDesc}</span>
                    <span className="ml-2 text-xs text-slate-400">matched with: {m.expenseDesc}</span>
                  </div>
                  <span className="font-bold">{formatCurrency(m.bankAmount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bank only */}
        {results.bankOnly.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-bold text-amber-700">In Bank Only (not logged in app)</h3>
            <div className="space-y-2">
              {results.bankOnly.map((b, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-amber-50 p-3 text-sm ring-1 ring-amber-200">
                  <div>
                    <span className="font-medium">{formatDate(b.date)}</span>
                    <span className="ml-2 text-slate-600">{b.description}</span>
                  </div>
                  <span className="font-bold">{formatCurrency(b.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Logged only */}
        {results.loggedOnly.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-bold text-red-700">Logged Only (not in bank)</h3>
            <div className="space-y-2">
              {results.loggedOnly.map((l, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm ring-1 ring-red-200">
                  <div>
                    <span className="font-medium">{formatDate(l.date)}</span>
                    <span className="ml-2 text-slate-600">{l.description}</span>
                  </div>
                  <span className="font-bold">{formatCurrency(l.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // UPLOAD VIEW
  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{error}</div>
      )}

      {/* Reconciliation name */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Reconciliation Name</label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. March 2026 DBS Statement"
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
      </div>

      {/* Mode toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setMode('csv')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${mode === 'csv' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
        >
          CSV/Excel Upload
        </button>
        <button
          onClick={() => setMode('manual')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${mode === 'manual' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
        >
          Manual Entry
        </button>
      </div>

      {mode === 'csv' ? (
        <div className="rounded-xl bg-white p-6 shadow-sm space-y-4">
          {/* File upload */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Upload Bank Statement</label>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {/* Column mapping */}
          {headers.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500">Date Column</label>
                <select value={dateCol} onChange={e => setDateCol(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">
                  {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500">Description Column</label>
                <select value={descCol} onChange={e => setDescCol(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">
                  {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500">Amount Column</label>
                <select value={amountCol} onChange={e => setAmountCol(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">
                  {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
              </div>
            </div>
          )}

          {/* Amount convention */}
          {headers.length > 0 && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={negativeIsExpense}
                onChange={e => setNegativeIsExpense(e.target.checked)}
                className="rounded border-slate-300"
              />
              Negative amounts = money out (expenses)
            </label>
          )}

          {/* Preview */}
          {rows.length > 0 && (
            <p className="text-xs text-slate-500">{rows.length} transactions loaded from file</p>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-white p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Enter Transactions (one per line: Date | Description | Amount)
            </label>
            <textarea
              value={manualText}
              onChange={e => setManualText(e.target.value)}
              rows={8}
              placeholder={`2026-03-01 | AMAZON | 45.99\n2026-03-02 | UBER | 12.50\n2026-03-05 | OFFICE DEPOT | 89.00`}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
      )}

      {/* Tolerance settings */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Date Tolerance (days)</label>
            <input
              type="number"
              min="0"
              max="30"
              value={dateTolerance}
              onChange={e => setDateTolerance(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Amount Tolerance (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amountTolerance}
              onChange={e => setAmountTolerance(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Run button */}
      <button
        onClick={runReconciliation}
        disabled={loading}
        className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Running...' : 'Run Reconciliation'}
      </button>
    </div>
  )
}
