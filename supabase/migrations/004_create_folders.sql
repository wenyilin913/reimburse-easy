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
