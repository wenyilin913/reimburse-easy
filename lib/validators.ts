// Zod validation schemas
// These define the rules for what valid data looks like.
// Used in both the browser (instant feedback) and server (security).

import { z } from 'zod'
import { CATEGORIES, CARD_TYPES, EXPENSE_STATUSES, CURRENCIES } from './constants'

// ---- Auth ----

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const signupSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  full_name: z.string().min(1, 'Full name is required').max(100),
  company_name: z.string().min(1, 'Company name is required').max(100),
})

// ---- Expenses ----

const currencyCodes = CURRENCIES.map(c => c.code) as [string, ...string[]]
const categoryValues = [...CATEGORIES] as [string, ...string[]]
const cardTypeValues = [...CARD_TYPES] as [string, ...string[]]
const statusValues = [...EXPENSE_STATUSES] as [string, ...string[]]

export const expenseSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  category: z.enum(categoryValues),
  description: z.string().min(1, 'Description is required').max(500),
  currency: z.enum(currencyCodes),
  original_amount: z.number().positive('Amount must be greater than 0'),
  exchange_rate: z.number().positive('Exchange rate must be greater than 0'),
  usd_amount: z.number().min(0),
  card_type: z.enum(cardTypeValues),
  receipt_id: z.string().uuid().nullable().optional(),
  status: z.enum(statusValues).default('pending'),
  remarks: z.string().max(1000).nullable().optional(),
})

// ---- Folders ----

export const folderSchema = z.object({
  employee_id: z.string().uuid('Please select an employee'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM format'),
})

// ---- Employees ----

export const employeeSchema = z.object({
  full_name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Please enter a valid email'),
  role: z.enum(['admin', 'approver', 'employee']),
  department: z.string().max(100).nullable().optional(),
  bank_name: z.string().max(100).nullable().optional(),
  bank_account_no: z.string().max(50).nullable().optional(),
  bank_routing_no: z.string().max(50).nullable().optional(),
})

// ---- Company Settings ----

export const companySettingsSchema = z.object({
  name: z.string().min(1, 'Company name is required').max(100),
  base_currency: z.enum(currencyCodes),
})

// ---- Exchange Rates ----

export const exchangeRateSchema = z.object({
  currency: z.enum(currencyCodes),
  rate_to_usd: z.number().positive('Rate must be greater than 0'),
  effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

// ---- Bank Reconciliation ----

export const reconciliationSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  date_tolerance: z.number().int().min(0).max(30).default(5),
  amount_tolerance: z.number().min(0).max(100).default(0.10),
})

export const bankTransactionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  description: z.string().nullable().optional(),
  amount: z.number(),
})

// Type exports for use in components
export type LoginInput = z.infer<typeof loginSchema>
export type SignupInput = z.infer<typeof signupSchema>
export type ExpenseInput = z.infer<typeof expenseSchema>
export type FolderInput = z.infer<typeof folderSchema>
export type EmployeeInput = z.infer<typeof employeeSchema>
export type CompanySettingsInput = z.infer<typeof companySettingsSchema>
export type ExchangeRateInput = z.infer<typeof exchangeRateSchema>
export type ReconciliationInput = z.infer<typeof reconciliationSchema>
export type BankTransactionInput = z.infer<typeof bankTransactionSchema>
