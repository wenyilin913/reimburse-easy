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
