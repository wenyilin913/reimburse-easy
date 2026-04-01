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
