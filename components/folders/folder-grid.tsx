'use client'

// Folder Grid Component
// Shows a searchable grid of folder cards with a "New Folder" button.
// This is a Client Component because it manages search state and modal state.

import { useState } from 'react'
import Link from 'next/link'
import { formatCurrency, formatMonth } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { NewFolderModal } from '@/components/folders/new-folder-modal'
import type { Profile } from '@/lib/types/database'

interface FolderCardData {
  id: string
  employeeName: string
  month: string
  expenseCount: number
  receiptCount: number
  totalUsd: number
  status: string
}

interface FolderGridProps {
  folders: FolderCardData[]
  employees: Profile[]
  companyId: string
}

export function FolderGrid({ folders, employees, companyId }: FolderGridProps) {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  // Filter folders by search text
  const filtered = folders.filter(f => {
    const q = search.toLowerCase()
    return (
      f.employeeName.toLowerCase().includes(q) ||
      f.month.includes(q) ||
      formatMonth(f.month).toLowerCase().includes(q)
    )
  })

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-6 flex items-center gap-3">
        <input
          type="text"
          placeholder="Search folders..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <div className="flex-1" />
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Folder
        </button>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm">
          <p className="text-sm text-slate-400">
            {folders.length === 0
              ? 'No folders yet. Create one to get started!'
              : 'No folders match your search.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map(folder => (
            <Link
              key={folder.id}
              href={`/folders/${folder.id}`}
              className="group rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-blue-300"
            >
              {/* Employee name + status */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-400" />
                  <span className="text-sm font-bold text-slate-800">{folder.employeeName}</span>
                </div>
                <Badge status={folder.status} />
              </div>

              {/* Month */}
              <p className="mt-2 text-lg font-semibold text-slate-700">
                {formatMonth(folder.month)}
              </p>

              {/* Stats */}
              <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                <span>{folder.expenseCount} expense{folder.expenseCount !== 1 ? 's' : ''}</span>
                <span>{folder.receiptCount} receipt{folder.receiptCount !== 1 ? 's' : ''}</span>
              </div>

              {/* Total */}
              <p className="mt-2 text-lg font-extrabold text-slate-800">
                {formatCurrency(folder.totalUsd)}
              </p>
            </Link>
          ))}
        </div>
      )}

      {/* New Folder Modal */}
      <NewFolderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        employees={employees}
        companyId={companyId}
      />
    </div>
  )
}
