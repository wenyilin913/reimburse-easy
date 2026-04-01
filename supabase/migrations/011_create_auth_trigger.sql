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
