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
