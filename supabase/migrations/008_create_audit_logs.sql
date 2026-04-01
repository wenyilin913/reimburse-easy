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
