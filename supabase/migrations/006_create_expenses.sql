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
