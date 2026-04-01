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
