// Constants used throughout the application.
// Centralizing these means if you add a new currency or category,
// you change it in one place and it updates everywhere.

export const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
] as const

export const CATEGORIES = [
  'Courier',
  'Telecommunication',
  'Office Supplies',
  'Food & Drinks',
  'Subscription',
  'Travel',
  'Entertainment',
  'Other',
] as const

export const CARD_TYPES = [
  'Personal Card',
  'Cash',
  'Company Card',
  'Bank Transfer',
] as const

export const EXPENSE_STATUSES = [
  'pending',
  'submitted',
  'approved',
  'paid',
  'rejected',
] as const

export const FOLDER_STATUSES = [
  'open',
  'submitted',
  'approved',
  'paid',
  'rejected',
] as const

export const USER_ROLES = [
  'admin',
  'approver',
  'employee',
] as const

// Status display configuration (badge colors and labels)
export const STATUS_CONFIG = {
  pending:   { label: 'Pending',   bg: 'bg-amber-100',  text: 'text-amber-800' },
  submitted: { label: 'Submitted', bg: 'bg-blue-100',   text: 'text-blue-800' },
  approved:  { label: 'Approved',  bg: 'bg-green-100',  text: 'text-green-800' },
  paid:      { label: 'Paid',      bg: 'bg-purple-100', text: 'text-purple-800' },
  rejected:  { label: 'Rejected',  bg: 'bg-red-100',    text: 'text-red-800' },
  open:      { label: 'Open',      bg: 'bg-gray-100',   text: 'text-gray-800' },
} as const

// Role display configuration
export const ROLE_CONFIG = {
  admin:    { label: 'Admin',    bg: 'bg-red-100',    text: 'text-red-800' },
  approver: { label: 'Approver', bg: 'bg-blue-100',   text: 'text-blue-800' },
  employee: { label: 'Employee', bg: 'bg-gray-100',   text: 'text-gray-800' },
} as const

// File upload limits
export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]
