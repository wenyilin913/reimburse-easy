'use client'

// Receipt Gallery Component
// Shows uploaded receipt thumbnails with drag-and-drop upload zone.
// Clicking a receipt shows it full-size. Receipts can be linked to expenses.

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Receipt } from '@/lib/types/database'

interface ReceiptGalleryProps {
  receipts: Receipt[]
  folderId: string
  canUpload: boolean
}

export function ReceiptGallery({ receipts, folderId, canUpload }: ReceiptGalleryProps) {
  const router = useRouter()
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [viewingReceipt, setViewingReceipt] = useState<Receipt | null>(null)
  const [viewUrl, setViewUrl] = useState<string | null>(null)

  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    setUploading(true)
    for (const file of Array.from(files)) {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folderId', folderId)

      const response = await fetch('/api/receipts/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json()
        alert(`Upload failed: ${data.error}`)
      }
    }
    setUploading(false)
    router.refresh()
  }, [folderId, router])

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files)
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(e.target.files)
      e.target.value = ''
    }
  }

  async function viewReceipt(receipt: Receipt) {
    setViewingReceipt(receipt)
    setViewUrl(null)
    const response = await fetch(`/api/receipts/${receipt.id}/url`)
    if (response.ok) {
      const data = await response.json()
      setViewUrl(data.url)
    }
  }

  async function deleteReceipt(receipt: Receipt) {
    if (!confirm(`Delete receipt "${receipt.file_name}"?`)) return
    const supabase = createClient()

    // Unlink from any expenses
    await supabase
      .from('expenses')
      .update({ receipt_id: null })
      .eq('receipt_id', receipt.id)

    // Delete storage file
    await supabase.storage.from('receipts').remove([receipt.file_path])

    // Delete metadata record
    await supabase.from('receipts').delete().eq('id', receipt.id)

    router.refresh()
  }

  return (
    <div>
      {/* Upload zone */}
      {canUpload && (
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`mb-4 flex items-center justify-center rounded-xl border-2 border-dashed p-6 transition ${
            dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-white'
          }`}
        >
          <div className="text-center">
            <svg className="mx-auto h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="mt-2 text-sm text-slate-600">
              {uploading ? 'Uploading...' : 'Drag & drop receipts here, or'}
            </p>
            <label className="mt-1 cursor-pointer text-sm font-semibold text-blue-600 hover:text-blue-700">
              browse files
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileSelect}
                className="hidden"
                disabled={uploading}
              />
            </label>
            <p className="mt-1 text-xs text-slate-400">JPG, PNG, WebP, or PDF (max 10MB)</p>
          </div>
        </div>
      )}

      {/* Receipt grid */}
      {receipts.length === 0 ? (
        <div className="rounded-xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-400">No receipts uploaded yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {receipts.map(receipt => (
            <div
              key={receipt.id}
              className="group relative cursor-pointer overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-blue-300"
              onClick={() => viewReceipt(receipt)}
            >
              {/* Thumbnail placeholder */}
              <div className="flex h-24 items-center justify-center bg-slate-50">
                {receipt.mime_type?.startsWith('image/') ? (
                  <svg className="h-10 w-10 text-slate-300" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5a2.25 2.25 0 002.25-2.25V5.25a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 003.75 21z" />
                  </svg>
                ) : (
                  <svg className="h-10 w-10 text-red-300" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                )}
              </div>

              {/* File name */}
              <div className="p-2">
                <p className="truncate text-xs font-medium text-slate-700">{receipt.file_name}</p>
              </div>

              {/* Delete button (on hover) */}
              {canUpload && (
                <button
                  onClick={e => { e.stopPropagation(); deleteReceipt(receipt) }}
                  className="absolute right-1 top-1 hidden rounded bg-red-500 p-1 text-white shadow group-hover:block hover:bg-red-600"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* View Receipt Modal */}
      {viewingReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => { setViewingReceipt(null); setViewUrl(null) }}
        >
          <div
            className="max-h-[90vh] max-w-3xl overflow-auto rounded-xl bg-white p-4 shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">{viewingReceipt.file_name}</h3>
              <button
                onClick={() => { setViewingReceipt(null); setViewUrl(null) }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {viewUrl ? (
              viewingReceipt.mime_type?.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewUrl} alt={viewingReceipt.file_name} className="max-h-[70vh] rounded-lg" />
              ) : (
                <iframe src={viewUrl} className="h-[70vh] w-full rounded-lg" title={viewingReceipt.file_name} />
              )
            ) : (
              <div className="flex h-48 items-center justify-center">
                <p className="text-sm text-slate-400">Loading...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
