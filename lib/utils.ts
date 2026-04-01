// Utility functions used throughout the application.
// These are small helper functions that format data for display.

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Combines Tailwind CSS classes safely (handles conflicts)
// Usage: cn('bg-red-500', condition && 'bg-blue-500')
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format a number as currency
// formatCurrency(1234.5, 'USD') → "$1,234.50"
export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

// Format a date string for display
// formatDate('2026-03-15') → "Mar 15, 2026"
export function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// Format a datetime string for display
// formatDateTime('2026-03-15T14:30:00Z') → "Mar 15, 2026, 2:30 PM"
export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// Format month string for display
// formatMonth('2026-03') → "March 2026"
export function formatMonth(monthStr: string): string {
  const [year, month] = monthStr.split('-')
  const date = new Date(Number(year), Number(month) - 1)
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

// Generate a URL-friendly slug from text
// slugify("Acme Corp") → "acme-corp"
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
