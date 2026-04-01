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
