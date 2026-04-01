// TypeScript types for the database schema
// These types tell TypeScript exactly what columns exist in each table,
// so you get autocomplete and error checking when writing queries.
//
// In production, you'd auto-generate this file with:
//   npx supabase gen types typescript --project-id YOUR_PROJECT_ID
// For now, we define them manually to match our migration files.

export type Database = {
  public: {
    Tables: {
      companies: {
        Row: Company
        Insert: Partial<Pick<Company, 'id' | 'created_at' | 'updated_at'>> & Omit<Company, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Company, 'id' | 'created_at'>>
        Relationships: []
      }
      profiles: {
        Row: Profile
        Insert: Partial<Pick<Profile, 'created_at' | 'updated_at'>> & Omit<Profile, 'created_at' | 'updated_at'>
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'profiles_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] }
        ]
      }
      exchange_rates: {
        Row: ExchangeRate
        Insert: Partial<Pick<ExchangeRate, 'id' | 'created_at' | 'effective_date'>> & Omit<ExchangeRate, 'id' | 'created_at' | 'effective_date'>
        Update: Partial<Omit<ExchangeRate, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'exchange_rates_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] }
        ]
      }
      folders: {
        Row: Folder
        Insert: Partial<Pick<Folder, 'id' | 'created_at' | 'updated_at' | 'status' | 'submitted_at' | 'approved_by' | 'approved_at' | 'rejection_reason'>> & Omit<Folder, 'id' | 'created_at' | 'updated_at' | 'status' | 'submitted_at' | 'approved_by' | 'approved_at' | 'rejection_reason'>
        Update: Partial<Omit<Folder, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'folders_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] },
          { foreignKeyName: 'folders_employee_id_fkey'; columns: ['employee_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ]
      }
      expenses: {
        Row: Expense
        Insert: Partial<Pick<Expense, 'id' | 'created_at' | 'updated_at' | 'status' | 'card_type' | 'receipt_id' | 'remarks'>> & Omit<Expense, 'id' | 'created_at' | 'updated_at' | 'status' | 'card_type' | 'receipt_id' | 'remarks'>
        Update: Partial<Omit<Expense, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'expenses_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] },
          { foreignKeyName: 'expenses_folder_id_fkey'; columns: ['folder_id']; referencedRelation: 'folders'; referencedColumns: ['id'] },
          { foreignKeyName: 'expenses_employee_id_fkey'; columns: ['employee_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'expenses_receipt_id_fkey'; columns: ['receipt_id']; referencedRelation: 'receipts'; referencedColumns: ['id'] }
        ]
      }
      receipts: {
        Row: Receipt
        Insert: Partial<Pick<Receipt, 'id' | 'created_at' | 'folder_id' | 'file_size' | 'mime_type'>> & Omit<Receipt, 'id' | 'created_at' | 'folder_id' | 'file_size' | 'mime_type'>
        Update: Partial<Omit<Receipt, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'receipts_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] },
          { foreignKeyName: 'receipts_folder_id_fkey'; columns: ['folder_id']; referencedRelation: 'folders'; referencedColumns: ['id'] }
        ]
      }
      bank_reconciliations: {
        Row: BankReconciliation
        Insert: Partial<Pick<BankReconciliation, 'id' | 'created_at' | 'status' | 'summary' | 'date_tolerance' | 'amount_tolerance'>> & Omit<BankReconciliation, 'id' | 'created_at' | 'status' | 'summary' | 'date_tolerance' | 'amount_tolerance'>
        Update: Partial<Omit<BankReconciliation, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'bank_reconciliations_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] }
        ]
      }
      bank_transactions: {
        Row: BankTransaction
        Insert: Partial<Pick<BankTransaction, 'id' | 'created_at' | 'description' | 'matched_expense_id'>> & Omit<BankTransaction, 'id' | 'created_at' | 'description' | 'matched_expense_id'>
        Update: Partial<Omit<BankTransaction, 'id' | 'created_at'>>
        Relationships: [
          { foreignKeyName: 'bank_transactions_reconciliation_id_fkey'; columns: ['reconciliation_id']; referencedRelation: 'bank_reconciliations'; referencedColumns: ['id'] }
        ]
      }
      audit_logs: {
        Row: AuditLog
        Insert: Partial<Pick<AuditLog, 'id' | 'created_at' | 'user_id' | 'entity_id' | 'metadata' | 'ip_address'>> & Omit<AuditLog, 'id' | 'created_at' | 'user_id' | 'entity_id' | 'metadata' | 'ip_address'>
        Update: Record<string, never>
        Relationships: [
          { foreignKeyName: 'audit_logs_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] }
        ]
      }
      notifications: {
        Row: Notification
        Insert: Partial<Pick<Notification, 'id' | 'created_at' | 'message' | 'entity_type' | 'entity_id' | 'is_read'>> & Omit<Notification, 'id' | 'created_at' | 'message' | 'entity_type' | 'entity_id' | 'is_read'>
        Update: Partial<Pick<Notification, 'is_read'>>
        Relationships: [
          { foreignKeyName: 'notifications_company_id_fkey'; columns: ['company_id']; referencedRelation: 'companies'; referencedColumns: ['id'] },
          { foreignKeyName: 'notifications_user_id_fkey'; columns: ['user_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ]
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// =====================
// Row types (what you get when you read from the database)
// =====================

export type Company = {
  id: string
  name: string
  slug: string
  base_currency: string
  created_at: string
  updated_at: string
}

export type UserRole = 'admin' | 'approver' | 'employee'

export type Profile = {
  id: string
  company_id: string
  full_name: string
  email: string
  role: UserRole
  department: string | null
  bank_name: string | null
  bank_account_no: string | null
  bank_routing_no: string | null
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ExchangeRate = {
  id: string
  company_id: string
  currency: string
  rate_to_usd: number
  effective_date: string
  created_at: string
}

export type FolderStatus = 'open' | 'submitted' | 'approved' | 'paid' | 'rejected'

export type Folder = {
  id: string
  company_id: string
  employee_id: string
  month: string
  status: FolderStatus
  submitted_at: string | null
  approved_by: string | null
  approved_at: string | null
  rejection_reason: string | null
  created_at: string
  updated_at: string
}

export type ExpenseStatus = 'pending' | 'submitted' | 'approved' | 'paid' | 'rejected'

export type Expense = {
  id: string
  company_id: string
  folder_id: string
  employee_id: string
  date: string
  category: string
  description: string
  currency: string
  original_amount: number
  exchange_rate: number
  usd_amount: number
  card_type: string
  receipt_id: string | null
  status: ExpenseStatus
  remarks: string | null
  created_at: string
  updated_at: string
}

export type Receipt = {
  id: string
  company_id: string
  folder_id: string | null
  uploaded_by: string
  file_name: string
  file_path: string
  file_size: number | null
  mime_type: string | null
  created_at: string
}

export type BankReconciliation = {
  id: string
  company_id: string
  created_by: string
  name: string
  date_tolerance: number
  amount_tolerance: number
  status: 'draft' | 'completed'
  summary: Record<string, number> | null
  created_at: string
}

export type BankTransaction = {
  id: string
  reconciliation_id: string
  company_id: string
  date: string
  description: string | null
  amount: number
  matched_expense_id: string | null
  created_at: string
}

export type AuditLog = {
  id: string
  company_id: string
  user_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  metadata: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

export type Notification = {
  id: string
  company_id: string
  user_id: string
  type: string
  title: string
  message: string | null
  entity_type: string | null
  entity_id: string | null
  is_read: boolean
  created_at: string
}

// =====================
// Joined types (when you fetch related data together)
// =====================

export type FolderWithEmployee = Folder & {
  employee: Profile
}

export type ExpenseWithReceipt = Expense & {
  receipt: Receipt | null
}

export type FolderDetail = Folder & {
  employee: Profile
  expenses: ExpenseWithReceipt[]
  receipts: Receipt[]
}
