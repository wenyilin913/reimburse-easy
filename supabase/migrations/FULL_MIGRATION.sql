-- ===========================================
-- FILE: supabase/migrations/001_create_companies.sql
-- ===========================================

-- COMPANIES TABLE
-- This is the root of multi-tenancy. Every piece of data in the app
-- belongs to a company. Row Level Security ensures complete isolation.

CREATE TABLE companies (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,                -- URL-friendly name, e.g. "acme-corp"
  base_currency TEXT NOT NULL DEFAULT 'USD',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger to auto-update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER companies_updated_at
  BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ===========================================
-- FILE: supabase/migrations/002_create_profiles.sql
-- ===========================================

-- PROFILES TABLE
-- Links Supabase Auth users to companies. Each user belongs to exactly
-- one company and has a role: admin, approver, or employee.
-- The id column references auth.users — so when a user signs up via
-- Supabase Auth, their profile row uses the same ID.

CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  full_name       TEXT NOT NULL,
  email           TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'employee'
                  CHECK (role IN ('admin', 'approver', 'employee')),
  department      TEXT,
  bank_name       TEXT,
  bank_account_no TEXT,
  bank_routing_no TEXT,
  avatar_url      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes speed up common queries
CREATE INDEX idx_profiles_company ON profiles(company_id);
CREATE INDEX idx_profiles_email ON profiles(email);

-- Auto-update timestamp
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ===========================================
-- FILE: supabase/migrations/003_create_exchange_rates.sql
-- ===========================================

-- EXCHANGE RATES TABLE
-- Stores FX rates per company. Each company can have their own rates.
-- The effective_date allows historical rate tracking — so you can see
-- what rate was used when an expense was created months ago.

CREATE TABLE exchange_rates (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id     UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  currency       TEXT NOT NULL,                    -- e.g. 'SGD', 'CNY', 'EUR'
  rate_to_usd    NUMERIC(12,6) NOT NULL,           -- 1 unit of currency = X USD
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, currency, effective_date)     -- one rate per currency per day per company
);

CREATE INDEX idx_fx_company_currency ON exchange_rates(company_id, currency, effective_date DESC);


-- ===========================================
-- FILE: supabase/migrations/004_create_folders.sql
-- ===========================================

-- FOLDERS TABLE
-- Organizes expenses by employee + month. Think of it like a physical
-- folder on a desk: "Jamie's March 2026 expenses".
-- The folder itself has a status that tracks the approval workflow.

CREATE TABLE folders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  month            TEXT NOT NULL,                   -- 'YYYY-MM' format, e.g. '2026-03'
  status           TEXT NOT NULL DEFAULT 'open'
                   CHECK (status IN ('open', 'submitted', 'approved', 'paid', 'rejected')),
  submitted_at     TIMESTAMPTZ,
  approved_by      UUID REFERENCES profiles(id),
  approved_at      TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, employee_id, month)           -- one folder per employee per month
);

CREATE INDEX idx_folders_company ON folders(company_id);
CREATE INDEX idx_folders_employee ON folders(company_id, employee_id);
CREATE INDEX idx_folders_month ON folders(company_id, month);

CREATE TRIGGER folders_updated_at
  BEFORE UPDATE ON folders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ===========================================
-- FILE: supabase/migrations/005_create_receipts.sql
-- ===========================================

-- RECEIPTS TABLE
-- Stores metadata about uploaded receipt files. The actual files live in
-- Supabase Storage (cloud file storage), not in the database.
-- This table just records: who uploaded what, where it's stored, and
-- which folder it belongs to.

CREATE TABLE receipts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  folder_id     UUID REFERENCES folders(id) ON DELETE SET NULL,
  uploaded_by   UUID NOT NULL REFERENCES profiles(id),
  file_name     TEXT NOT NULL,                    -- original filename, e.g. 'receipt_march.jpg'
  file_path     TEXT NOT NULL,                    -- path in Supabase Storage bucket
  file_size     INTEGER,                          -- size in bytes
  mime_type     TEXT,                             -- e.g. 'image/jpeg', 'application/pdf'
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_receipts_company ON receipts(company_id);
CREATE INDEX idx_receipts_folder ON receipts(folder_id);


-- ===========================================
-- FILE: supabase/migrations/006_create_expenses.sql
-- ===========================================

-- EXPENSES TABLE
-- The heart of the application. Each row is one expense claim:
-- "Jamie spent $45.99 on office supplies on March 5th, paid with personal card."
--
-- Key design decisions:
-- - original_amount + currency + exchange_rate + usd_amount: we store both
--   the original amount AND the converted USD amount so we never lose data
-- - status tracks the approval workflow: pending → submitted → approved → paid
-- - receipt_id links to a specific receipt file (optional)

CREATE TABLE expenses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  folder_id       UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  employee_id     UUID NOT NULL REFERENCES profiles(id),
  date            DATE NOT NULL,
  category        TEXT NOT NULL,
  description     TEXT NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'USD',
  original_amount NUMERIC(14,2) NOT NULL,
  exchange_rate   NUMERIC(12,6) NOT NULL DEFAULT 1.0,
  usd_amount      NUMERIC(14,2) NOT NULL,
  card_type       TEXT DEFAULT 'Personal Card',
  receipt_id      UUID REFERENCES receipts(id) ON DELETE SET NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','submitted','approved','paid','rejected')),
  remarks         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_company ON expenses(company_id);
CREATE INDEX idx_expenses_folder ON expenses(folder_id);
CREATE INDEX idx_expenses_employee ON expenses(company_id, employee_id);
CREATE INDEX idx_expenses_status ON expenses(company_id, status);
CREATE INDEX idx_expenses_date ON expenses(company_id, date);

CREATE TRIGGER expenses_updated_at
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


-- ===========================================
-- FILE: supabase/migrations/007_create_bank_reconciliations.sql
-- ===========================================

-- BANK RECONCILIATIONS TABLE
-- Each row is a reconciliation session: "I imported my DBS bank statement
-- for March and matched it against logged expenses."
-- The summary JSONB stores quick stats: {matched: 12, bankOnly: 3, logOnly: 1}

CREATE TABLE bank_reconciliations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_by       UUID NOT NULL REFERENCES profiles(id),
  name             TEXT NOT NULL,                  -- e.g. 'March 2026 DBS Statement'
  date_tolerance   INTEGER NOT NULL DEFAULT 5,     -- days
  amount_tolerance NUMERIC(10,2) NOT NULL DEFAULT 0.10,  -- USD
  status           TEXT NOT NULL DEFAULT 'draft'
                   CHECK (status IN ('draft', 'completed')),
  summary          JSONB,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_recon_company ON bank_reconciliations(company_id);

-- BANK TRANSACTIONS TABLE
-- Individual rows from the imported bank statement.
-- matched_expense_id is set when the reconciliation algorithm finds a match.

CREATE TABLE bank_transactions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reconciliation_id   UUID NOT NULL REFERENCES bank_reconciliations(id) ON DELETE CASCADE,
  company_id          UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  date                DATE NOT NULL,
  description         TEXT,
  amount              NUMERIC(14,2) NOT NULL,
  matched_expense_id  UUID REFERENCES expenses(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bank_tx_recon ON bank_transactions(reconciliation_id);


-- ===========================================
-- FILE: supabase/migrations/008_create_audit_logs.sql
-- ===========================================

-- AUDIT LOGS TABLE
-- An immutable record of every important action in the system.
-- "Jamie created expense #123 on March 5th at 2:30pm"
-- "Sarah approved folder March-2026 on March 10th at 9:15am"
--
-- This is critical for financial compliance — auditors need to see
-- who approved what and when. The metadata JSONB stores before/after
-- values so you can see exactly what changed.
--
-- IMPORTANT: This table is INSERT-only. No one can update or delete logs.

CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES profiles(id),
  action      TEXT NOT NULL,                     -- e.g. 'expense.created', 'expense.approved'
  entity_type TEXT NOT NULL,                     -- e.g. 'expense', 'folder', 'receipt'
  entity_id   UUID,
  metadata    JSONB,                             -- {old: {...}, new: {...}, reason: "..."}
  ip_address  INET,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_company ON audit_logs(company_id, created_at DESC);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);


-- ===========================================
-- FILE: supabase/migrations/009_create_notifications.sql
-- ===========================================

-- NOTIFICATIONS TABLE
-- In-app notifications for the approval workflow.
-- "Your March expenses have been approved by Sarah"
-- "Jamie submitted expenses for your review"
--
-- The notification bell in the top bar shows unread count.
-- Clicking opens the notifications page.

CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,                     -- 'approval_request', 'approved', 'rejected', 'paid'
  title       TEXT NOT NULL,
  message     TEXT,
  entity_type TEXT,                              -- 'folder', 'expense'
  entity_id   UUID,
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notif_user ON notifications(user_id, is_read, created_at DESC);


-- ===========================================
-- FILE: supabase/migrations/010_create_rls_policies.sql
-- ===========================================

-- ROW LEVEL SECURITY (RLS) POLICIES
-- ===================================
-- These policies are the backbone of multi-tenant security.
-- Every query to the database is automatically filtered:
--   "Only show rows where company_id matches the logged-in user's company"
--
-- Even if your application code has a bug, RLS prevents data leakage
-- between companies. This is enforced at the PostgreSQL level.

-- =====================
-- HELPER FUNCTIONS
-- =====================

-- Returns the company_id of the currently logged-in user
CREATE OR REPLACE FUNCTION get_my_company_id()
RETURNS UUID AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Returns the role of the currently logged-in user
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- =====================
-- COMPANIES
-- =====================
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Users can only see their own company
CREATE POLICY "Users can view own company"
  ON companies FOR SELECT
  USING (id = get_my_company_id());

-- Only admins can update company settings
CREATE POLICY "Admins can update own company"
  ON companies FOR UPDATE
  USING (id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- PROFILES
-- =====================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users can see all profiles in their company (needed for employee lists, approver names)
CREATE POLICY "Company members can view profiles"
  ON profiles FOR SELECT
  USING (company_id = get_my_company_id());

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid());

-- Admins can update any profile in their company (e.g., change roles)
CREATE POLICY "Admins can update company profiles"
  ON profiles FOR UPDATE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- Admins can insert new profiles (invite employees)
CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- EXCHANGE RATES
-- =====================
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view exchange rates"
  ON exchange_rates FOR SELECT
  USING (company_id = get_my_company_id());

CREATE POLICY "Admins can manage exchange rates"
  ON exchange_rates FOR INSERT
  WITH CHECK (company_id = get_my_company_id() AND get_my_role() = 'admin');

CREATE POLICY "Admins can update exchange rates"
  ON exchange_rates FOR UPDATE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

CREATE POLICY "Admins can delete exchange rates"
  ON exchange_rates FOR DELETE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- FOLDERS
-- =====================
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;

-- Everyone in the company can see all folders
CREATE POLICY "Company members can view folders"
  ON folders FOR SELECT
  USING (company_id = get_my_company_id());

-- Any authenticated user can create a folder in their company
CREATE POLICY "Users can create folders"
  ON folders FOR INSERT
  WITH CHECK (company_id = get_my_company_id());

-- Employees can update their own open/rejected folders; approvers/admins can update any
CREATE POLICY "Users can update folders"
  ON folders FOR UPDATE
  USING (
    company_id = get_my_company_id()
    AND (
      (employee_id = auth.uid() AND status IN ('open', 'rejected'))
      OR get_my_role() IN ('admin', 'approver')
    )
  );

-- Only admins can delete folders
CREATE POLICY "Admins can delete folders"
  ON folders FOR DELETE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- EXPENSES
-- =====================
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Everyone in the company can see all expenses
CREATE POLICY "Company members can view expenses"
  ON expenses FOR SELECT
  USING (company_id = get_my_company_id());

-- Users can insert expenses into their company
CREATE POLICY "Users can create expenses"
  ON expenses FOR INSERT
  WITH CHECK (company_id = get_my_company_id() AND employee_id = auth.uid());

-- Employees can update own pending/rejected expenses; approvers/admins can update any
CREATE POLICY "Users can update expenses"
  ON expenses FOR UPDATE
  USING (
    company_id = get_my_company_id()
    AND (
      (employee_id = auth.uid() AND status IN ('pending', 'rejected'))
      OR get_my_role() IN ('admin', 'approver')
    )
  );

-- Only admins can delete expenses
CREATE POLICY "Admins can delete expenses"
  ON expenses FOR DELETE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- RECEIPTS
-- =====================
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view receipts"
  ON receipts FOR SELECT
  USING (company_id = get_my_company_id());

CREATE POLICY "Users can upload receipts"
  ON receipts FOR INSERT
  WITH CHECK (company_id = get_my_company_id());

CREATE POLICY "Admins can delete receipts"
  ON receipts FOR DELETE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- BANK RECONCILIATIONS
-- =====================
ALTER TABLE bank_reconciliations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view reconciliations"
  ON bank_reconciliations FOR SELECT
  USING (company_id = get_my_company_id());

-- Only admins can create/manage reconciliations
CREATE POLICY "Admins can create reconciliations"
  ON bank_reconciliations FOR INSERT
  WITH CHECK (company_id = get_my_company_id() AND get_my_role() = 'admin');

CREATE POLICY "Admins can update reconciliations"
  ON bank_reconciliations FOR UPDATE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- BANK TRANSACTIONS
-- =====================
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view bank transactions"
  ON bank_transactions FOR SELECT
  USING (company_id = get_my_company_id());

CREATE POLICY "Admins can manage bank transactions"
  ON bank_transactions FOR INSERT
  WITH CHECK (company_id = get_my_company_id() AND get_my_role() = 'admin');

CREATE POLICY "Admins can update bank transactions"
  ON bank_transactions FOR UPDATE
  USING (company_id = get_my_company_id() AND get_my_role() = 'admin');

-- =====================
-- AUDIT LOGS
-- =====================
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Anyone in the company can read audit logs
CREATE POLICY "Company members can view audit logs"
  ON audit_logs FOR SELECT
  USING (company_id = get_my_company_id());

-- Anyone in the company can insert audit logs (the app creates them on actions)
CREATE POLICY "Users can create audit logs"
  ON audit_logs FOR INSERT
  WITH CHECK (company_id = get_my_company_id());

-- NO UPDATE OR DELETE policies — audit logs are immutable

-- =====================
-- NOTIFICATIONS
-- =====================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  USING (user_id = auth.uid());

-- Any authenticated user can create notifications (the app creates them on actions)
CREATE POLICY "Users can create notifications"
  ON notifications FOR INSERT
  WITH CHECK (company_id = get_my_company_id());

-- Users can mark their own notifications as read
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  USING (user_id = auth.uid());


-- ===========================================
-- FILE: supabase/migrations/011_create_auth_trigger.sql
-- ===========================================

-- AUTH TRIGGER: Auto-create company + profile on signup
-- ======================================================
-- When a new user signs up through Supabase Auth, this trigger
-- automatically:
--   1. Creates a new company for them
--   2. Creates their profile as an admin of that company
--
-- This means the signup flow is simple: user enters email, password,
-- company name, and full name. Everything else is handled automatically.

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_company_id UUID;
  company_name TEXT;
  company_slug TEXT;
  user_name TEXT;
BEGIN
  -- Extract metadata from the signup form
  company_name := COALESCE(NEW.raw_user_meta_data->>'company_name', 'My Company');
  user_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

  -- Create a URL-friendly slug from the company name
  -- "Acme Corp" → "acme-corp", add random suffix to avoid collisions
  company_slug := LOWER(REGEXP_REPLACE(company_name, '[^a-zA-Z0-9]+', '-', 'g'));
  company_slug := company_slug || '-' || LEFT(NEW.id::text, 8);

  -- Step 1: Create the company
  INSERT INTO companies (name, slug)
  VALUES (company_name, company_slug)
  RETURNING id INTO new_company_id;

  -- Step 2: Create the user's profile as admin
  INSERT INTO profiles (id, company_id, full_name, email, role)
  VALUES (NEW.id, new_company_id, user_name, NEW.email, 'admin');

  -- Step 3: Seed default exchange rates for the new company
  INSERT INTO exchange_rates (company_id, currency, rate_to_usd) VALUES
    (new_company_id, 'USD', 1.000000),
    (new_company_id, 'SGD', 0.741000),
    (new_company_id, 'CNY', 0.138000),
    (new_company_id, 'EUR', 1.082000),
    (new_company_id, 'GBP', 1.265000),
    (new_company_id, 'HKD', 0.128000),
    (new_company_id, 'MYR', 0.223000),
    (new_company_id, 'AUD', 0.649000),
    (new_company_id, 'JPY', 0.006700);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach the trigger to Supabase Auth's users table
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- ===========================================
-- FILE: supabase/migrations/012_create_storage_bucket.sql
-- ===========================================

-- STORAGE BUCKET for receipt files
-- Creates a private bucket (not publicly accessible).
-- Files are accessed only via signed URLs generated by the app.

INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policy: users can only upload to their company's folder
CREATE POLICY "Company members can upload receipts"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM companies
      WHERE id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- Storage policy: users can only view their company's receipts
CREATE POLICY "Company members can view receipts"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM companies
      WHERE id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    )
  );

-- Storage policy: admins can delete receipts
CREATE POLICY "Admins can delete receipts"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'receipts'
    AND (SELECT role FROM profiles WHERE id = auth.uid()) = 'admin'
  );


